const exercises = [
  {
    "id": "lu-git-fundamentals-1",
    "title": "Inspect a population data revision",
    "guide": "Compare the working population file with its last commit. The notebook and revision history are illustrative.",
    "meaning": "The population rose by 8,986. The two totals come from the file versions, while the path filter excludes commits that only changed the data.",
    "source": "git status --short\ngit diff -- data/rows.json\ngit log -3 --oneline -- analyse.ipynb\n# A saved two-line revision check\nprintf 'Earlier revision: 2025 = 681973\\nCurrent revision: 2026 = 690959\\n'",
    "number": 1,
    "commands": "git status --short\ngit diff -- data/rows.json\ngit log -3 --oneline -- analyse.ipynb",
    "output": [
      "On main\n M data/rows.json",
      "data/rows.json\n− [2025,681973]\n+ [2026,690959]\nPopulation change  8,986",
      "916e4dd  Notebook revision 3\nedd4b8e  Notebook revision 2\n6618a6e  Notebook revision 1"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-417",
    "title": "Initialize a repository",
    "guide": "Create a repository called my_project with a local identity.",
    "meaning": "The name and email belong to this temporary repository. No global setting changes.",
    "source": "cd my_project\ngit init -b main\ngit config user.name \"Your Name\"\ngit config user.email \"you@example.com\"\necho \"Repository status:\"\ngit status",
    "number": 2,
    "commands": "git init -b main\ngit config user.name \"Your Name\"\ngit config user.email \"you@example.com\"\ngit status",
    "output": [
      "Initialised main",
      "user.name  Your Name",
      "user.email  you@example.com",
      "On main\nWorking tree clean"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-418",
    "title": "Stage and commit",
    "guide": "Stage 2025, edit the working year and commit. Try changing the second year.",
    "meaning": "The commit takes 2025 from the index. The subsequent edit stays in the working file.",
    "source": "# In a new demonstration repository\nprintf 'year = 2025\\n' > analysis.py\ngit add analysis.py\nprintf 'year = 2026\\n' > analysis.py\ngit diff --staged\ngit diff",
    "number": 3,
    "commands": "echo \"year = 2025\" > analysis.py\ngit add analysis.py\necho \"year = 2026\" > analysis.py\ngit diff --staged\ngit diff\ngit commit -m \"Save the staged year\"\ngit status",
    "output": [
      "Updated analysis.py",
      "Staged analysis.py",
      "Updated analysis.py",
      "analysis.py\n+ year = 2025",
      "analysis.py\n− year = 2025\n+ year = 2026",
      "581dcf6  Save the staged year · 0 parent(s)",
      "On main\n M analysis.py"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-419",
    "title": "Inspect history and differences",
    "guide": "Inspect three commits and compare HEAD, the index and the working file.",
    "meaning": "The latest commit only added notes. The analysis file has three distinct versions in HEAD, the index and the working directory.",
    "source": "echo \"Commit history:\"\ngit log --oneline\ngit log --oneline -- analysis.py\ngit diff\ngit diff --staged\ngit show HEAD\ngit diff HEAD~1 HEAD",
    "number": 4,
    "commands": "git log --oneline\ngit log --oneline -- analysis.py\ngit diff\ngit diff --staged\ngit show HEAD\ngit diff HEAD~1 HEAD",
    "output": [
      "beaa8f4  Add notes\n3a49dd8  Update analysis\n6c56120  Create analysis",
      "3a49dd8  Update analysis\n6c56120  Create analysis",
      "analysis.py\n− year = 2026\n+ year = 2027",
      "analysis.py\n− year = 2025\n+ year = 2026",
      "beaa8f4  Add notes\nnotes.txt\n+ Notes",
      "notes.txt\n+ Notes"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-420",
    "title": "Restore or undo changes",
    "guide": "Unstage the new year and check that the edit survives.",
    "meaning": "The index returns to the committed year. The working file keeps the edit. The other undo commands in the local notes have different effects.",
    "source": "# Unstage but keep the file edits\ngit restore --staged analysis.py\n# Discard unstaged tracked edits\n# git restore analysis.py\n# Undo a commit with a new commit\n# git revert HEAD\n# Move branch back, keep edits staged\n# git reset --soft HEAD~1\necho \"Working tree:\"\ngit status",
    "number": 5,
    "commands": "git status\ngit restore --staged analysis.py\ngit status\ngit diff",
    "output": [
      "On main\nM  analysis.py",
      "Unstaged analysis.py · working file retained",
      "On main\n M analysis.py",
      "analysis.py\n− year = 2025\n+ year = 2026"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-421",
    "title": "Ignore generated or sensitive files",
    "guide": "Test ignore rules on synthetic paths in a fresh repository.",
    "meaning": "The analysis script stays visible. Ignore rules do not remove tracked files or erase history.",
    "source": "work=$(mktemp -d) && cd \"$work\" || exit 1\ngit init -q\nprintf '%s\\n' '.venv/' '.env' 'data/private/' '*.pyc' > .gitignore\ngit check-ignore -v .venv/example .env data/private/patients.csv\ngit check-ignore -v analysis.py || echo \"analysis.py is visible\"",
    "number": 6,
    "commands": "printf '%s\\n' '.venv/' '.env' 'data/private/' '*.pyc' > .gitignore\ngit check-ignore -v .venv/example .env data/private/patients.csv cache.pyc analysis.py",
    "output": [
      ".venv/  .env  data/private/  *.pyc",
      "Ignored  .venv/example\nIgnored  .env\nIgnored  data/private/patients.csv\nIgnored  cache.pyc\nVisible  analysis.py"
    ],
    "transfer": "local"
  },
  {
    "id": "lu-git-intermediate-1",
    "title": "Compare a report branch with main",
    "guide": "Compare a report and a measure with their common ancestor. The lab uses a small report fixture.",
    "meaning": "The report branch changed two files. An independent notes commit on main is outside the feature diff.",
    "source": "git diff main...HEAD -- present.qmd source/measure.js\ngit log main..HEAD --oneline",
    "number": 7,
    "commands": "git diff main...HEAD -- present.qmd source/measure.js\ngit log main..HEAD --oneline",
    "output": [
      "Common base  6880a1f\npresent.qmd\n− Year: 2025\n+ Year: 2026\nsource/measure.js\n− const year = 2025\n+ const year = 2026",
      "8382994  Report 2026"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-424",
    "title": "Create and switch branches",
    "guide": "Commit a changed year on a new branch, then return to main.",
    "meaning": "The original branch still points to the earlier file. Switch back to feature/analysis to recover the new value.",
    "source": "git switch main\ngit switch -c feature/analysis\n# Edit and save files\ngit add analysis.py\ngit commit -m \"Add analysis\"\necho \"Local branches:\"\ngit branch\ngit switch main",
    "number": 8,
    "commands": "git switch main\ngit switch -c feature/analysis\necho \"year = 2026\" > analysis.py\ngit add analysis.py\ngit commit -m \"Add analysis\"\ngit branch\ngit switch main\ncat analysis.py",
    "output": [
      "On main",
      "On feature/analysis",
      "Updated analysis.py",
      "Staged analysis.py",
      "868d0d7  Add analysis · 1 parent(s)",
      "* feature/analysis\n  main",
      "On main",
      "analysis.py  year = 2025"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-425",
    "title": "Compare and merge branches",
    "guide": "Review the report branch, merge it and check both files.",
    "meaning": "Both years should match after the fast-forward. Deleting a merged branch leaves its commits reachable from main.",
    "source": "echo \"Branch history:\"\ngit log --graph --oneline --all\ngit diff main...feature/analysis\ngit switch main\ngit merge feature/analysis\ngit branch -d feature/analysis\npython -c \"caption_year=2026; data_year=2026; assert caption_year==data_year\" ",
    "number": 9,
    "commands": "git log --graph --oneline --all\ngit diff main...feature/analysis\ngit switch main\ngit merge feature/analysis\ngit branch -d feature/analysis\ncat present.qmd source/measure.js",
    "output": [
      "8382994  Report 2026\n6880a1f  Report 2025",
      "Common base  6880a1f\npresent.qmd\n− Year: 2025\n+ Year: 2026\nsource/measure.js\n− const year = 2025\n+ const year = 2026",
      "On main",
      "Fast-forward · 8382994",
      "Deleted feature/analysis",
      "present.qmd  Year: 2026\nsource/measure.js  const year = 2026\nYears agree"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-426",
    "title": "Resolve a merge conflict",
    "guide": "Both branches edited the same year. Step through the merge and choose a year before staging the resolution.",
    "meaning": "The merge pauses at the conflict. Edit the echo command to keep another year. The final commit records both parents.",
    "source": "work=$(mktemp -d) && cd \"$work\" || exit 1\ngit init -q -b main\ngit config user.name \"Example\"\ngit config user.email \"example@example.invalid\"\necho \"year = 2024\" > analysis.py\ngit add analysis.py\ngit commit -qm base\ngit switch -qc update\necho \"year = 2025\" > analysis.py\ngit commit -qam update\ngit switch -q main\necho \"year = 2026\" > analysis.py\ngit commit -qam current\ngit merge update\ngit diff --cc analysis.py\necho \"year = 2026\" > analysis.py\ngit add analysis.py\ngit commit -qm \"Keep the current year\"\ncat analysis.py",
    "number": 10,
    "commands": "git merge update\ngit diff --cc analysis.py\necho \"year = 2026\" > analysis.py\ngit add analysis.py\ngit commit -m \"Resolve the year\"\ncat analysis.py",
    "output": [
      "Conflict. Inspect the markers, replace the file and stage the resolution.\n<<<<<<< main\nyear = 2026\n=======\nyear = 2025\n>>>>>>> update\n",
      "<<<<<<< main\nyear = 2026\n=======\nyear = 2025\n>>>>>>> update\n",
      "Updated analysis.py",
      "Staged analysis.py",
      "7b45203  Resolve the year · 2 parent(s)",
      "analysis.py  year = 2026"
    ],
    "transfer": "local"
  },
  {
    "id": "existing-427",
    "title": "Work with remote repositories",
    "guide": "Start with an empty practice repository and an empty peer. Inspect origin before the first push.",
    "meaning": "The lab copies Git objects and tracks the branch locally. The shell example creates a bare repository and clones it on disk.",
    "source": "git init --bare -b main demo.git\ngit clone demo.git p\ncd p\necho \"Remote URLs:\"\ngit remote -v\ngit commit --allow-empty -m \"Start demo\"\ngit push -u origin main",
    "number": 11,
    "commands": "git remote -v\ngit commit --allow-empty -m \"Start demo\"\ngit push -u origin main",
    "output": [
      "origin  memory://peer (simulated)",
      "a618ae7  Start demo · 0 parent(s)",
      "Simulated push · origin/main  a618ae7"
    ],
    "transfer": "simulated"
  },
  {
    "id": "existing-428",
    "title": "Fetch and fast-forward main",
    "guide": "Fetch the next year. Inspect the working file before and after the fast-forward.",
    "meaning": "Fetching updates origin/main. Only the merge changes the working file. Try the divergent starting state to see a refused fast-forward.",
    "source": "git switch main\ngit fetch origin\ngit log main..origin/main --oneline\ngit merge --ff-only origin/main",
    "number": 12,
    "commands": "git switch main\ngit fetch origin\ngit log main..origin/main --oneline\ncat analysis.py\ngit merge --ff-only origin/main\ncat analysis.py",
    "output": [
      "On main",
      "Simulated fetch · origin/main  dc566de",
      "dc566de  Publish 2026",
      "analysis.py  year = 2025",
      "Fast-forward · dc566de",
      "analysis.py  year = 2026"
    ],
    "transfer": "simulated"
  },
  {
    "id": "existing-429",
    "title": "Collaborate using feature branches",
    "guide": "Update main and publish a plot branch to the simulated peer.",
    "meaning": "The peer receives a separate feature branch. Opening a pull request is a separate action on a hosting platform.",
    "source": "git switch main\ngit pull --ff-only origin main\ngit switch -c feature/plots\n# Edit, stage and commit\ngit push -u origin feature/plots\n# Open a pull request on the hosting site\necho \"Tracking branches:\"\ngit branch -vv",
    "number": 13,
    "commands": "git switch main\ngit pull --ff-only origin main\ngit switch -c feature/plots\necho \"plot(year)\" > plot.py\ngit add plot.py\ngit commit -m \"Add a plot\"\ngit push -u origin feature/plots\ngit branch -vv",
    "output": [
      "On main",
      "Simulated fetch · origin/main  dc566de\nFast-forward · dc566de",
      "On feature/plots",
      "Updated plot.py",
      "Staged plot.py",
      "0fe21ac  Add a plot · 1 parent(s)",
      "Simulated push · origin/feature/plots  0fe21ac",
      "* feature/plots  0fe21ac [origin/feature/plots]\n  main  dc566de [origin/main]"
    ],
    "transfer": "simulated"
  }
];
