---
title: Search
description: Search open access research articles on New-Era-Research.
layout: default
---

<section class="container mx-auto px-6 py-16 lg:py-24">
  <div class="max-w-2xl mx-auto text-center">
    <p class="eyebrow mb-3">Search</p>
    <h1 class="font-serif text-3xl lg:text-4xl font-bold text-text mb-3">Find research</h1>
    <p class="text-text-secondary mb-8">Search by title, abstract, author, or topic.</p>
    <form action="/articles/" method="GET" role="search" class="flex flex-col sm:flex-row gap-3">
      <label for="search-input" class="sr-only">Search articles</label>
      <input id="search-input" name="search" type="search" placeholder="Search articles..." class="input flex-1" required />
      <button type="submit" class="inline-flex items-center justify-center rounded-md font-medium transition-colors bg-primary-600 text-white hover:bg-primary-700 px-6 py-3 text-sm">
        Search
      </button>
    </form>
    <p class="text-xs text-text-muted mt-5">
      Or browse <a href="/categories/" class="link">by field</a> or <a href="/tags/" class="link">by topic</a>.
    </p>
  </div>
</section>
