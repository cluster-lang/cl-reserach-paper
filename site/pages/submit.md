---
title: Submit Research
description: Create your .cld research paper bundle with sequenced images and tables, submit via GitHub Issue, or email zk-mohammad@proton.me.
layout: default
---

<header class="page-header">
  <div class="container mx-auto px-4 sm:px-6 py-10 lg:py-12">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      <span aria-current="page">Submit Research</span>
    </nav>
    <p class="eyebrow mb-2">Open Access Publishing &middot; Article Studio</p>
    <h1 class="font-serif text-3xl lg:text-4xl font-bold text-text mb-2">Submit Your Research</h1>
    <p class="text-text-secondary max-w-2xl">
      Build a publication-ready <code>.cld</code> manuscript with sequenced images and tables right in your browser, then submit via <strong>Email (<a href="mailto:zk-mohammad@proton.me" class="link">zk-mohammad@proton.me</a>)</strong> or <strong>GitHub Issue</strong>.
    </p>
  </div>
</header>

<section class="container mx-auto px-4 sm:px-6 py-8 sm:py-10 lg:py-12">
  <div class="flex flex-wrap gap-2 mb-8 border-b border-border pb-4" role="tablist" aria-label="Submission methods">
    <button type="button" data-submit-tab="cms" class="btn btn-primary text-sm" role="tab" aria-selected="true">
      1. .cld Article Studio &amp; Email Bundle
    </button>
    <button type="button" data-submit-tab="github" class="btn btn-secondary text-sm" role="tab" aria-selected="false">
      2. Submit via GitHub Issue
    </button>
    <button type="button" data-submit-tab="direct" class="btn btn-secondary text-sm" role="tab" aria-selected="false">
      3. Cluster Backend Upload
    </button>
  </div>

  <!-- TAB 1: .CLD ARTICLE CMS STUDIO -->
  <div data-submit-panel="cms" class="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-8 items-start">
    <div class="space-y-6">
      <!-- Paper Metadata -->
      <div class="border border-border rounded-lg bg-white dark:bg-surface-800 p-5 sm:p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <h2 class="font-serif text-xl font-bold text-text">Manuscript Details</h2>
          <div class="flex flex-wrap items-center gap-2">
            <span id="cms-autosave-status" class="text-[11px] font-medium text-primary-600 dark:text-primary-400"></span>
            <span class="text-xs font-mono text-text-muted" id="cms-filename-badge">2026-12-25-untitled-paper.cld</span>
          </div>
        </div>

        <div>
          <label for="cms-title" class="block text-sm font-medium text-text mb-1.5">Headline (Article Title) *</label>
          <input id="cms-title" type="text" class="input" placeholder="e.g., Efficient Sparse Attention for Long-Context Reasoning" />
        </div>

        <div>
          <label for="cms-subtitle" class="block text-sm font-medium text-text mb-1.5">Sub-headline / Abstract Summary *</label>
          <textarea id="cms-subtitle" rows="2" class="input resize-y" placeholder="A concise 1-2 sentence summary of your research findings..."></textarea>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label for="cms-author" class="block text-sm font-medium text-text mb-1.5">Author Name *</label>
            <input id="cms-author" type="text" class="input" placeholder="Dr. Jane Doe" />
          </div>
          <div>
            <label for="cms-email" class="block text-sm font-medium text-text mb-1.5">Author Email</label>
            <input id="cms-email" type="email" class="input" placeholder="jane.doe@university.edu" />
          </div>
        </div>

        <div class="grid sm:grid-cols-3 gap-4">
          <div>
            <label for="cms-category" class="block text-sm font-medium text-text mb-1.5">Category</label>
            <select id="cms-category" class="input">
              <option value="Computer Science">Computer Science</option>
              <option value="Biology">Biology</option>
              <option value="Physics">Physics</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Medicine">Medicine</option>
              <option value="Engineering">Engineering</option>
              <option value="Social Sciences">Social Sciences</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label for="cms-tags" class="block text-sm font-medium text-text mb-1.5">Tags (comma-separated)</label>
            <input id="cms-tags" type="text" class="input" placeholder="ai, systems, benchmarks" />
          </div>
          <div>
            <label for="cms-series" class="block text-sm font-medium text-text mb-1.5">Series (optional)</label>
            <input id="cms-series" type="text" class="input" placeholder="e.g., Systems Research" />
          </div>
        </div>

        <div>
          <label for="cms-cover-input" class="block text-sm font-medium text-text mb-1.5">Cover Image (optional)</label>
          <div class="flex flex-wrap items-center gap-3">
            <input id="cms-cover-input" type="file" accept="image/*" class="text-sm text-text-secondary" />
            <span id="cms-cover-name" class="text-xs font-mono text-text-muted"></span>
          </div>
        </div>
      </div>

      <!-- Sequenced Content Blocks -->
      <div class="border border-border rounded-lg bg-white dark:bg-surface-800 p-5 sm:p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 class="font-serif text-xl font-bold text-text">Sequenced Content Builder</h2>
            <p class="text-xs text-text-muted mt-0.5">Add sections, text, images, and tables in exact reading order. Uploaded images are placed at their exact position in the <code>.cld</code>.</p>
          </div>
        </div>

        <div id="cms-blocks-list" class="space-y-4"></div>

        <div class="pt-3 border-t border-border flex flex-wrap gap-2">
          <button type="button" data-cms-add="heading" class="btn btn-secondary text-xs">+ Heading</button>
          <button type="button" data-cms-add="paragraph" class="btn btn-secondary text-xs">+ Paragraph</button>
          <button type="button" data-cms-add="image" class="btn btn-secondary text-xs">+ Upload Image (In Sequence)</button>
          <button type="button" data-cms-add="table" class="btn btn-secondary text-xs">+ Table</button>
          <button type="button" data-cms-add="list" class="btn btn-secondary text-xs">+ Bullet List</button>
          <button type="button" data-cms-add="code" class="btn btn-secondary text-xs">+ Code Block</button>
          <button type="button" data-cms-add="quote" class="btn btn-secondary text-xs">+ Blockquote</button>
        </div>
      </div>
    </div>

    <!-- Right Column: Live .cld Preview & Download / Email -->
    <aside class="space-y-5 lg:sticky lg:top-24">
      <div class="border border-border rounded-lg bg-white dark:bg-surface-800 p-5 space-y-4">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-text-muted">Export &amp; Send Article</h3>
        <p class="text-xs text-text-secondary leading-relaxed">
          Download your <strong>.zip bundle</strong> (containing the <code>.cld</code> file + all uploaded images in <code>images/</code>) and attach it in an email to <a href="mailto:zk-mohammad@proton.me" class="link font-medium">zk-mohammad@proton.me</a>.
        </p>

        <div class="space-y-2.5">
          <button type="button" id="cms-download-zip-btn" class="btn btn-primary w-full text-sm">
            Download .zip Bundle (.cld + Images)
          </button>
          <button type="button" id="cms-download-cld-btn" class="btn btn-secondary w-full text-xs">
            Download .cld File Only
          </button>
          <a id="cms-email-btn" href="mailto:zk-mohammad@proton.me" class="btn btn-secondary w-full text-xs">
            Open Email to zk-mohammad@proton.me
          </a>
        </div>

        <p id="cms-export-status" class="text-xs text-primary-600 dark:text-primary-400 hidden" role="status"></p>
      </div>

      <div class="border border-border rounded-lg bg-white dark:bg-surface-800 p-5 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-text-muted">Live .cld Output</h3>
          <button type="button" id="cms-copy-cld-btn" class="text-xs link">Copy .cld</button>
        </div>
        <pre id="cms-cld-preview" class="text-[11px] font-mono bg-surface-50 dark:bg-surface-900 border border-border rounded p-3 max-h-[380px] overflow-auto whitespace-pre-wrap break-words text-text-secondary"></pre>
      </div>
    </aside>
  </div>

  <!-- TAB 2: GITHUB ISSUE SUBMISSION -->
  <div data-submit-panel="github" class="hidden max-w-3xl">
    <div class="border border-border rounded-lg bg-white dark:bg-surface-800 p-6 lg:p-8 space-y-5">
      <h2 class="font-serif text-2xl font-bold text-text">Submit via GitHub Issue</h2>
      <p class="text-sm text-text-secondary leading-relaxed">
        If you have a GitHub account, you can submit your paper directly as a tracked GitHub Issue. You can drag-and-drop your <code>.cld</code> file, PDF, and figure images straight into the GitHub Issue editor.
      </p>
      <div class="p-4 rounded-lg border border-border bg-surface-50 dark:bg-surface-900 text-xs text-text-secondary space-y-1.5">
        <p><strong>Tip:</strong> Fill out your paper in Tab 1 (<code>.cld Article Studio</code>) first, then click the button below to pre-fill the GitHub Issue with your title, author, abstract, and generated <code>.cld</code> source.</p>
      </div>
      <div class="flex flex-wrap gap-3">
        <a id="cms-github-issue-btn"
           href="https://github.com/cluster-lang/research-paper-bank/issues/new?title=%5BPaper%20Submission%5D%20&labels=submission,pending-review"
           target="_blank"
           rel="noopener noreferrer"
           class="btn btn-primary text-sm">
          Open Pre-Filled GitHub Issue &rarr;
        </a>
        <a href="mailto:zk-mohammad@proton.me?subject=Research%20Paper%20Submission" class="btn btn-secondary text-sm">
          Or Email zk-mohammad@proton.me
        </a>
      </div>
    </div>
  </div>

  <!-- TAB 3: DIRECT CLUSTER BACKEND UPLOAD -->
  <div data-submit-panel="direct" class="hidden">
    <div class="grid lg:grid-cols-[minmax(0,1fr)_280px] gap-10 items-start max-w-5xl">
      <div class="border border-border rounded-lg bg-white dark:bg-surface-800 p-6 lg:p-8">
        <div id="submit-status-box" class="hidden mb-6"></div>

        <form id="manuscript-submit-form" class="space-y-6" action="/api/submit" method="POST" enctype="multipart/form-data">
          <div class="grid md:grid-cols-2 gap-5">
            <div>
              <label for="firstName" class="block text-sm font-medium text-text mb-1.5">First name</label>
              <input id="firstName" name="firstName" placeholder="Jane" class="input" required />
            </div>
            <div>
              <label for="lastName" class="block text-sm font-medium text-text mb-1.5">Last name</label>
              <input id="lastName" name="lastName" placeholder="Doe" class="input" required />
            </div>
          </div>

          <div class="grid md:grid-cols-2 gap-5">
            <div>
              <label for="email" class="block text-sm font-medium text-text mb-1.5">Email address</label>
              <input type="email" id="email" name="email" placeholder="jane.doe@university.edu" class="input" required />
            </div>
            <div>
              <label for="institution" class="block text-sm font-medium text-text mb-1.5">Institution / affiliation</label>
              <input id="institution" name="institution" placeholder="University of Science" class="input" required />
            </div>
          </div>

          <div>
            <label for="title" class="block text-sm font-medium text-text mb-1.5">Manuscript title</label>
            <input id="title" name="title" placeholder="Enter your manuscript title" class="input" required />
          </div>

          <div>
            <label for="category" class="block text-sm font-medium text-text mb-1.5">Field</label>
            <select id="category" name="category" class="input" required>
              <option value="">Select a field</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Biology">Biology</option>
              <option value="Physics">Physics</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Medicine">Medicine</option>
              <option value="Engineering">Engineering</option>
              <option value="Social Sciences">Social Sciences</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label for="abstract" class="block text-sm font-medium text-text mb-1.5">Abstract</label>
            <textarea id="abstract" name="abstract" rows="6" class="input resize-y" placeholder="Provide a brief summary of your research (max 300 words)" required></textarea>
          </div>

          <div>
            <label for="keywords" class="block text-sm font-medium text-text mb-1.5">Keywords</label>
            <input id="keywords" name="keywords" placeholder="keyword1, keyword2, keyword3" class="input" />
          </div>

          <div>
            <label for="manuscript" class="block text-sm font-medium text-text mb-1.5">Manuscript file</label>
            <div class="border border-dashed border-border rounded-lg p-6 text-center hover:border-primary-400 transition-colors bg-surface-50 dark:bg-surface-800">
              <input type="file" id="manuscript" name="manuscript" accept=".pdf,.doc,.docx,.tex,.md,.cld,.zip" class="sr-only" required />
              <label for="manuscript" class="cursor-pointer block">
                <p id="manuscript-file-label" class="text-sm font-medium text-text mb-1">Click to upload a file</p>
                <p class="text-xs text-text-muted">PDF, DOC, DOCX, MD, CLD, ZIP, or TEX (max 50 MB)</p>
              </label>
            </div>
          </div>

          <div class="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <button type="submit" class="btn btn-primary w-full sm:w-auto px-6 py-3 text-sm">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Submit Manuscript
            </button>
            <span class="text-xs text-text-muted">Submissions are licensed under CC BY 4.0 upon acceptance.</span>
          </div>
        </form>
      </div>

      <aside class="border border-border rounded-lg bg-surface-50 dark:bg-surface-800 p-6 space-y-4">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-text-muted">Editorial Checklist</h2>
        <ul class="space-y-3 text-sm text-text-secondary">
          <li>Original, unpublished work not under review elsewhere.</li>
          <li>All co-authors have approved submission.</li>
          <li>Complies with ethical &amp; data-availability standards.</li>
          <li>Published under CC BY 4.0 upon acceptance.</li>
        </ul>
      </aside>
    </div>
  </div>
</section>
