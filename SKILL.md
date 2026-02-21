---
name: linear
description: Manage Linear issues, projects, and cycles. List tasks, create issues, and check your workload directly from OpenClaw.
homepage: https://github.com/thorski1/openclaw-linear
metadata:
  {
    "openclaw":
      {
        "emoji": "🔷",
        "requires": { "bins": ["node"] },
        "env": ["LINEAR_API_KEY"],
        "install":
          [
            {
              "id": "linear-script",
              "kind": "script",
              "label": "Linear CLI Wrapper",
              "files": ["linear.mjs"],
            },
          ],
      },
  }
---

# Linear

A lightweight, zero-dependency skill to manage [Linear](https://linear.app) issues.

## Setup

1.  Get your **Personal API Key** from [Linear Settings -> API](https://linear.app/settings/api).
2.  Add it to your OpenClaw config or environment:
    *   Env: `export LINEAR_API_KEY="lin_api_..."`
    *   Config: `openclaw config set env.vars.LINEAR_API_KEY "lin_api_..."`

## Usage

### List Issues
See recent issues (default: top 10).
```bash
linear list
linear list --limit 5
```

### My Issues
See issues assigned to you.
```bash
linear me
```

### Create Issue
Create a new issue. Team ID is required (e.g., "ENG").
```bash
linear create --team ENG --title "Fix the thing" --description "It's broken"
```

### Get Issue
Get details for a specific issue ID.
```bash
linear get ENG-123
```
