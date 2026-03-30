<script setup>
import { computed, ref } from "vue";

const nextId = ref(4);
const draft = ref("");
const todos = ref([
  { id: 1, text: "Install dependencies", done: true },
  { id: 2, text: "Open the Vue app", done: false },
  { id: 3, text: "Ask Copilot for help", done: false }
]);

const totalCount = computed(() => todos.value.length);
const doneCount = computed(() => todos.value.filter((todo) => todo.done).length);

const visibleTodos = computed(() => todos.value);

function addTodo() {
  const text = draft.value.trim();

  if (!text) {
    return;
  }

  todos.value.unshift({
    id: nextId.value++,
    text,
    done: false
  });

  draft.value = "";
}

function toggleTodo(id) {
  const todo = todos.value.find((item) => item.id === id);

  if (!todo) {
    return;
  }

  todo.done = !todo.done;
}

// TODO: Add a filter for completed / active todos
// TODO: Add persistence using localStorage
// TODO: Add edit functionality for todos
</script>

<template>
  <main class="page">
    <section class="panel">
      <p class="eyebrow">Vue + Copilot</p>
      <h1>Todo Trainer</h1>
      <p class="intro">
        A small todo app with a few missing features. Use Copilot to extend it.
      </p>

      <form class="composer" @submit.prevent="addTodo">
        <input
          v-model="draft"
          type="text"
          placeholder="Add a new todo"
        />
        <button type="submit">Add</button>
      </form>

      <div class="stats">
        <span>Total: {{ totalCount }}</span>
        <span>Done: {{ doneCount }}</span>
      </div>
    </section>

    <section class="panel">
      <h2>Todos</h2>

      <ul class="todo-list">
        <li
          v-for="todo in visibleTodos"
          :key="todo.id"
          class="todo-item"
          :class="{ done: todo.done }"
        >
          <label>
            <input
              type="checkbox"
              :checked="todo.done"
              @change="toggleTodo(todo.id)"
            />
            <span>{{ todo.text }}</span>
          </label>
        </li>
      </ul>
    </section>
  </main>
</template>
