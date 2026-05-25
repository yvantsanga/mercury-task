<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        if ($user->isAdmin()) {
            $users = User::with('supervisor')->get();
        } elseif ($user->isSupervisor()) {
            $users = $user->agents()->get();
        } else {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        return response()->json($users);
    }

    public function store(Request $request)
    {
        if (!$request->user()->isAdmin()) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $request->validate([
            'name'          => 'required|string|max:255',
            'email'         => 'required|email|unique:users',
            'password'      => 'required|string|min:8',
            'role'          => 'required|in:admin,supervisor,agent',
            'supervisor_id' => 'nullable|exists:users,id',
        ]);

        $user = User::create([
            'name'          => $request->name,
            'email'         => $request->email,
            'password'      => Hash::make($request->password),
            'role'          => $request->role,
            'supervisor_id' => $request->supervisor_id,
        ]);

        AuditLog::log('created_user', 'User', $user->id, ['role' => $user->role]);

        return response()->json($user->load('supervisor'), 201);
    }

    public function update(Request $request, User $user)
    {
        if (!$request->user()->isAdmin()) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $request->validate([
            'name'          => 'sometimes|string|max:255',
            'email'         => 'sometimes|email|unique:users,email,' . $user->id,
            'password'      => 'sometimes|string|min:8',
            'role'          => 'sometimes|in:admin,supervisor,agent',
            'supervisor_id' => 'nullable|exists:users,id',
        ]);

        $data = $request->only(['name', 'email', 'role', 'supervisor_id']);
        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        $user->update($data);
        AuditLog::log('updated_user', 'User', $user->id);

        return response()->json($user->load('supervisor'));
    }

    public function destroy(Request $request, User $user)
    {
        if (!$request->user()->isAdmin()) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        AuditLog::log('deleted_user', 'User', $user->id);
        $user->delete();

        return response()->json(['message' => 'Utilisateur supprimé.']);
    }
}
