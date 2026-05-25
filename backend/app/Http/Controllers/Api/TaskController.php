<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Attachment;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class TaskController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Task::with(['agent', 'attachments']);

        // Agent : voit uniquement ses propres tâches
        if ($user->isAgent()) {
            $query->where('agent_id', $user->id);
        }
        // Superviseur : voit les tâches de ses agents
        elseif ($user->isSupervisor()) {
            $agentIds = $user->agents()->pluck('id');
            $query->whereIn('agent_id', $agentIds);
        }
        // Admin : voit tout (pas de filtre)

        // Filtres optionnels
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('agent_id') && !$user->isAgent()) {
            $query->where('agent_id', $request->agent_id);
        }
        if ($request->filled('date')) {
            $query->whereDate('treatment_date', $request->date);
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('e_electra_ref', 'like', "%$search%")
                  ->orWhere('client_name', 'like', "%$search%");
            });
        }

        return response()->json($query->latest()->paginate(20));
    }

    public function store(Request $request)
    {
        $request->validate([
            'e_electra_ref'  => 'required|string|unique:tasks',
            'client_name'    => 'required|string|max:255',
            'action_done'    => 'required|string',
            'action_pending' => 'nullable|string',
            'treatment_date' => 'required|date',
            'attachments.*'  => 'nullable|file|max:10240|mimes:jpeg,png,jpg,gif,pdf,doc,docx,xls,xlsx',
        ]);

        $task = Task::create([
            'e_electra_ref'  => $request->e_electra_ref,
            'client_name'    => $request->client_name,
            'action_done'    => $request->action_done,
            'action_pending' => $request->action_pending,
            'treatment_date' => $request->treatment_date,
            'agent_id'       => $request->user()->id,
            'status'         => Task::STATUS_DRAFT,
        ]);

        // Upload des pièces jointes
        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $path = $file->store('attachments/' . $task->id, 'public');
                Attachment::create([
                    'task_id'   => $task->id,
                    'file_name' => $file->getClientOriginalName(),
                    'file_path' => $path,
                    'file_type' => $file->getMimeType(),
                    'file_size' => $file->getSize(),
                ]);
            }
        }

        AuditLog::log('created_task', 'Task', $task->id, ['status' => $task->status]);

        return response()->json($task->load(['agent', 'attachments']), 201);
    }

    public function show(Request $request, Task $task)
    {
        $this->authorizeView($request->user(), $task);
        return response()->json($task->load(['agent', 'attachments']));
    }

    public function update(Request $request, Task $task)
    {
        $user = $request->user();
        $this->authorizeView($user, $task);

        // Seul un agent peut modifier une tâche en brouillon/rejetée
        if ($user->isAgent() && !in_array($task->status, [Task::STATUS_DRAFT, Task::STATUS_REJECTED])) {
            return response()->json(['message' => 'Modification impossible après soumission.'], 403);
        }

        $request->validate([
            'e_electra_ref'  => 'sometimes|string|unique:tasks,e_electra_ref,' . $task->id,
            'client_name'    => 'sometimes|string|max:255',
            'action_done'    => 'sometimes|string',
            'action_pending' => 'nullable|string',
            'treatment_date' => 'sometimes|date',
        ]);

        $old = $task->toArray();
        $task->update($request->only(['e_electra_ref', 'client_name', 'action_done', 'action_pending', 'treatment_date']));
        AuditLog::log('updated_task', 'Task', $task->id, ['before' => $old, 'after' => $task->fresh()->toArray()]);

        return response()->json($task->load(['agent', 'attachments']));
    }

    public function submit(Request $request, Task $task)
    {
        $user = $request->user();
        if ($task->agent_id !== $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }
        if (!in_array($task->status, [Task::STATUS_DRAFT, Task::STATUS_REJECTED])) {
            return response()->json(['message' => 'Cette tâche ne peut pas être soumise.'], 422);
        }

        $task->update(['status' => Task::STATUS_PENDING, 'supervisor_comment' => null]);
        AuditLog::log('submitted_task', 'Task', $task->id);

        return response()->json($task->load(['agent', 'attachments']));
    }

    public function validate(Request $request, Task $task)
    {
        $user = $request->user();
        if (!$user->isSupervisor() && !$user->isAdmin()) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }
        if ($task->status !== Task::STATUS_PENDING) {
            return response()->json(['message' => 'La tâche doit être en attente.'], 422);
        }

        $task->update(['status' => Task::STATUS_VALIDATED]);
        AuditLog::log('validated_task', 'Task', $task->id);

        return response()->json($task->load(['agent', 'attachments']));
    }

    public function reject(Request $request, Task $task)
    {
        $user = $request->user();
        if (!$user->isSupervisor() && !$user->isAdmin()) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }
        if ($task->status !== Task::STATUS_PENDING) {
            return response()->json(['message' => 'La tâche doit être en attente.'], 422);
        }

        $request->validate(['comment' => 'required|string|min:5']);
        $task->update(['status' => Task::STATUS_REJECTED, 'supervisor_comment' => $request->comment]);
        AuditLog::log('rejected_task', 'Task', $task->id, ['comment' => $request->comment]);

        return response()->json($task->load(['agent', 'attachments']));
    }

    public function destroy(Request $request, Task $task)
    {
        $user = $request->user();
        if (!$user->isAdmin() && $task->agent_id !== $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }
        if ($task->status !== Task::STATUS_DRAFT) {
            return response()->json(['message' => 'Seules les tâches en brouillon peuvent être supprimées.'], 422);
        }

        // Supprimer les fichiers liés
        foreach ($task->attachments as $att) {
            Storage::disk('public')->delete($att->file_path);
        }

        AuditLog::log('deleted_task', 'Task', $task->id);
        $task->delete();

        return response()->json(['message' => 'Tâche supprimée.']);
    }

    private function authorizeView($user, Task $task): void
    {
        if ($user->isAdmin()) return;
        if ($user->isAgent() && $task->agent_id === $user->id) return;
        if ($user->isSupervisor() && $user->agents()->where('id', $task->agent_id)->exists()) return;
        abort(403, 'Non autorisé.');
    }
}
