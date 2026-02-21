#!/usr/bin/env node

/**
 * Linear Skill for OpenClaw
 * Zero-dependency wrapper for Linear's GraphQL API.
 */

import https from 'https';

const API_KEY = process.env.LINEAR_API_KEY;
const API_URL = 'https://api.linear.app/graphql';

if (!API_KEY) {
  console.error('Error: LINEAR_API_KEY environment variable is not set.');
  process.exit(1);
}

// Simple GraphQL Client
async function gql(query, variables = {}) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ query, variables });
    const req = https.request(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': API_KEY,
        'User-Agent': 'OpenClaw-Linear-Skill/1.0'
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.errors) reject(new Error(JSON.stringify(json.errors, null, 2)));
          resolve(json.data);
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// --- Commands ---

async function listIssues(limit = 10) {
  const query = `
    query($limit: Int) {
      issues(first: $limit, orderBy: createdAt, filter: { state: { type: { neq: "completed" } } }) {
        nodes {
          identifier
          title
          state { name }
          assignee { displayName }
        }
      }
    }
  `;
  const data = await gql(query, { limit: parseInt(limit) });
  data.issues.nodes.forEach(issue => {
    console.log(`[${issue.identifier}] ${issue.title} (${issue.state.name}) @${issue.assignee?.displayName || 'Unassigned'}`);
  });
}

async function myIssues() {
  const query = `
    query {
      viewer {
        assignedIssues(first: 20, filter: { state: { type: { neq: "completed" } } }) {
          nodes {
            identifier
            title
            state { name }
            priorityLabel
          }
        }
      }
    }
  `;
  const data = await gql(query);
  if (data.viewer.assignedIssues.nodes.length === 0) {
    console.log("No active issues assigned to you.");
    return;
  }
  data.viewer.assignedIssues.nodes.forEach(issue => {
    console.log(`[${issue.identifier}] ${issue.title} [${issue.priorityLabel}] (${issue.state.name})`);
  });
}

async function createIssue(teamKey, title, description) {
  // First, find team ID
  const teamQuery = `query($key: String!) { team(key: $key) { id } }`;
  const teamData = await gql(teamQuery, { key: teamKey });
  
  if (!teamData.team) {
    console.error(`Error: Team '${teamKey}' not found.`);
    process.exit(1);
  }

  const createQuery = `
    mutation($teamId: String!, $title: String!, $description: String) {
      issueCreate(input: { teamId: $teamId, title: $title, description: $description }) {
        issue {
          identifier
          url
        }
      }
    }
  `;
  
  const result = await gql(createQuery, { 
    teamId: teamData.team.id, 
    title, 
    description 
  });
  
  const issue = result.issueCreate.issue;
  console.log(`Created issue ${issue.identifier}: ${issue.url}`);
}

async function getIssue(identifier) {
  const query = `
    query($id: String!) {
      issue(id: $id) {
        identifier
        title
        description
        state { name }
        assignee { displayName }
        url
      }
    }
  `;
  const data = await gql(query, { id: identifier });
  if (!data.issue) {
    console.error("Issue not found.");
    return;
  }
  const i = data.issue;
  console.log(`[${i.identifier}] ${i.title}`);
  console.log(`Status: ${i.state.name} | Assigned: ${i.assignee?.displayName || 'None'}`);
  console.log(`URL: ${i.url}`);
  console.log(`\n${i.description || '(No description)'}`);
}

// --- CLI Router ---

const args = process.argv.slice(2);
const command = args[0];

(async () => {
  try {
    switch (command) {
      case 'list':
        const limitArg = args.indexOf('--limit');
        const limit = limitArg > -1 ? args[limitArg + 1] : 10;
        await listIssues(limit);
        break;
      case 'me':
        await myIssues();
        break;
      case 'get':
        if (!args[1]) throw new Error("Usage: linear get <ISSUE-ID>");
        await getIssue(args[1]);
        break;
      case 'create':
        const teamIdx = args.indexOf('--team');
        const titleIdx = args.indexOf('--title');
        const descIdx = args.indexOf('--description');
        
        if (teamIdx === -1 || titleIdx === -1) {
          throw new Error("Usage: linear create --team <KEY> --title <TEXT> [--description <TEXT>]");
        }
        
        const team = args[teamIdx + 1];
        const title = args[titleIdx + 1];
        const desc = descIdx > -1 ? args[descIdx + 1] : '';
        
        await createIssue(team, title, desc);
        break;
      default:
        console.log("Usage: linear <list|me|get|create> [args]");
        console.log("  list [--limit N]");
        console.log("  me");
        console.log("  get <ID>");
        console.log("  create --team <KEY> --title <TEXT>");
        break;
    }
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }
})();
