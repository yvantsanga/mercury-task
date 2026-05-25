<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Admin
        User::create([
            'name'     => 'Administrateur',
            'email'    => 'admin@mercury-task.com',
            'password' => Hash::make('password'),
            'role'     => 'admin',
        ]);

        // Superviseur
        $supervisor = User::create([
            'name'     => 'Jean Superviseur',
            'email'    => 'superviseur@mercury-task.com',
            'password' => Hash::make('password'),
            'role'     => 'supervisor',
        ]);

        // Agents
        User::create([
            'name'          => 'Paul Agent',
            'email'         => 'agent1@mercury-task.com',
            'password'      => Hash::make('password'),
            'role'          => 'agent',
            'supervisor_id' => $supervisor->id,
        ]);

        User::create([
            'name'          => 'Marie Agent',
            'email'         => 'agent2@mercury-task.com',
            'password'      => Hash::make('password'),
            'role'          => 'agent',
            'supervisor_id' => $supervisor->id,
        ]);
    }
}
