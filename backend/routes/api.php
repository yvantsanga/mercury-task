<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| MERCURY TASK — API Routes
|--------------------------------------------------------------------------
*/

// Authentification (public)
Route::post('/login', [AuthController::class, 'login']);

// Routes protégées (Sanctum)
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Dashboard KPIs
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // Tâches — CRUD + Workflow
    Route::get('/tasks', [TaskController::class, 'index']);
    Route::post('/tasks', [TaskController::class, 'store']);
    Route::get('/tasks/{task}', [TaskController::class, 'show']);
    Route::put('/tasks/{task}', [TaskController::class, 'update']);
    Route::delete('/tasks/{task}', [TaskController::class, 'destroy']);
    Route::post('/tasks/{task}/submit',   [TaskController::class, 'submit']);
    Route::post('/tasks/{task}/validate', [TaskController::class, 'validate']);
    Route::post('/tasks/{task}/reject',   [TaskController::class, 'reject']);

    // Gestion des utilisateurs (Admin)
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{user}', [UserController::class, 'update']);
    Route::delete('/users/{user}', [UserController::class, 'destroy']);
});
