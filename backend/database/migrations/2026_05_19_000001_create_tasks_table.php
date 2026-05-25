<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->string('e_electra_ref')->unique();
            $table->string('client_name');
            $table->text('action_done');
            $table->text('action_pending')->nullable();
            $table->foreignId('agent_id')->constrained('users')->cascadeOnDelete();
            $table->enum('status', ['draft', 'pending', 'validated', 'rejected'])->default('draft');
            $table->text('supervisor_comment')->nullable();
            $table->date('treatment_date');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
