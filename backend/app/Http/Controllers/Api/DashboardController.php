<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function stats(Request $request)
    {
        $user  = $request->user();
        $today = Carbon::today();

        $query = Task::query();

        if ($user->isAgent()) {
            $query->where('agent_id', $user->id);
        } elseif ($user->isSupervisor()) {
            $agentIds = $user->agents()->pluck('id');
            $query->whereIn('agent_id', $agentIds);
        }

        $total     = (clone $query)->count();
        $today_count = (clone $query)->whereDate('created_at', $today)->count();
        $pending   = (clone $query)->where('status', Task::STATUS_PENDING)->count();
        $validated = (clone $query)->where('status', Task::STATUS_VALIDATED)->count();
        $rejected  = (clone $query)->where('status', Task::STATUS_REJECTED)->count();
        $draft     = (clone $query)->where('status', Task::STATUS_DRAFT)->count();

        // Top agents (admin/superviseur)
        $top_agents = [];
        if (!$user->isAgent()) {
            $agentQuery = $user->isSupervisor()
                ? User::whereIn('id', $user->agents()->pluck('id'))
                : User::where('role', 'agent');

            $top_agents = $agentQuery->withCount(['tasks as validated_count' => function ($q) {
                $q->where('status', Task::STATUS_VALIDATED);
            }, 'tasks as total_count'])
                ->orderByDesc('validated_count')
                ->limit(5)
                ->get(['id', 'name', 'email']);
        }

        return response()->json([
            'total'       => $total,
            'today'       => $today_count,
            'pending'     => $pending,
            'validated'   => $validated,
            'rejected'    => $rejected,
            'draft'       => $draft,
            'top_agents'  => $top_agents,
        ]);
    }
}
