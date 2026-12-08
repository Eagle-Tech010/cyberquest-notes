// Penetration test report writing: guide, template, worked example and draft checker.
// The sample company, hosts and results are invented for practice.

const FENCE = '```';
const code = (lang, text) => `${FENCE}${lang}\n${text}\n${FENCE}`;

export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low', 'Informational'];

export const findingBlock = (n) => `### F-${String(n).padStart(2, '0')}: {{weakness and where it is}}

**Severity:** {{Critical / High / Medium / Low / Informational}}
**Affected:** {{host, port, URL or account}}
**CVSS:** {{score and vector, or "not scored"}}

#### Description
{{What is wrong, and why it is a weakness. Two to four sentences.}}

#### Steps to reproduce
**Step 1.** {{what you did and from where}}

${code('bash', '{{exact command}}')}

**Step 2.** {{what came back that proves it. Add a screenshot with the picture button.}}

#### Impact
{{What an attacker gains, in business words.}}

#### Remediation
{{The specific fix, then how to stop it happening again.}}

#### References
{{CWE, OWASP, vendor advisory, MITRE ATT&CK ID}}
`;

export const REPORT_TEMPLATE = `> [!WARNING] CONFIDENTIAL. This report describes security weaknesses. Share it only with named people.

## Document control
| Item | Detail |
|------|--------|
| Client | {{client or lab name}} |
| Tester | {{your name}} |
| Test dates | {{start}} to {{end}} |
| Version | 0.1 draft |

## Executive summary
{{Write this LAST. No commands or tool names. What was tested, the overall risk, the one or two things that matter most, and what to do first.}}

**Overall risk:** {{Critical / High / Medium / Low}}

## Scope and rules of engagement
| In scope | Type | Notes |
|----------|------|-------|
| {{IP or URL}} | {{web / network / host}} | {{notes}} |

- **Out of scope:** {{what you must not touch}}
- **Permission:** {{who authorised the test, or the lab platform}}
- **Limits:** {{time, no denial of service, anything you could not test}}

## Methodology
{{The approach you followed, for example PTES, OWASP WSTG or NIST SP 800-115, and whether you started with any access.}}

## Reconnaissance and enumeration
${code('bash', '{{scan command}}')}

| Port | Service | Version | What it told you |
|------|---------|---------|------------------|
| {{port}} | {{service}} | {{version}} | {{lead}} |

## Attack chain
| Step | Phase | What happened | Finding | ATT&CK |
|------|-------|---------------|---------|--------|
| 1 | Recon | {{what}} | - | {{ID}} |
| 2 | Initial access | {{what}} | F-01 | {{ID}} |
| 3 | Privilege escalation | {{what}} | {{F-0x}} | {{ID}} |

{{Tell the story in a short paragraph: how each step made the next one possible, and which single fix would have broken the chain.}}

## Findings summary
| ID | Finding | Severity |
|----|---------|----------|
| F-01 | {{title}} | {{severity}} |

## Findings
${findingBlock(1)}
## Remediation roadmap
| When | Action | Fixes | Owner |
|------|--------|-------|-------|
| Immediately | {{action}} | F-01 | {{team}} |
| Within 30 days | {{action}} | {{ID}} | {{team}} |
| Longer term | {{action}} | {{ID}} | {{team}} |

## Cleanup
- [ ] Removed files and tools I uploaded
- [ ] Removed accounts and keys I created
- [ ] Told the client about anything I could not remove

## Appendix
{{Tools and versions, full scan output, timeline.}}
`;

export const SAMPLE_REPORT = `> [!NOTE] Practice example. "Acme Training Lab", the addresses and the results are invented.

## Document control
| Item | Detail |
|------|--------|
| Client | Acme Training Lab |
| Tester | Student tester |
| Test dates | 1 December 2026 to 2 December 2026 |
| Version | 1.0 |

## Executive summary
Acme Training Lab asked for a security test of one web server. Starting with no account, the tester gained **full administrative control** of the server in under a day. Anyone who can reach the website could do the same.

The main cause is a backup copy of the website left where the public can download it. It contained a password that also opened a staff login, and one convenience setting then allowed that login to take over the whole server.

An attacker could read or change all data on the server, or take the service offline. **Remove the public backup and change the exposed password today.** The other fixes should follow within 30 days.

**Overall risk:** Critical

## Scope and rules of engagement
| In scope | Type | Notes |
|----------|------|-------|
| 10.10.10.25 | Web server | Single Linux host |

- **Out of scope:** every other address, denial of service, social engineering
- **Permission:** written approval from the lab owner before testing began
- **Limits:** two days, so password guessing was not attempted

## Methodology
The test followed the PTES phases: reconnaissance, enumeration, exploitation, post-exploitation and reporting. Web checks were guided by the OWASP Web Security Testing Guide. No account or information was provided at the start.

## Reconnaissance and enumeration
${code('bash', 'nmap -sC -sV -p- -oN scan.txt 10.10.10.25')}

| Port | Service | Version | What it told us |
|------|---------|---------|-----------------|
| 22 | SSH | OpenSSH 8.9p1 | Remote login is exposed |
| 80 | HTTP | Apache 2.4.52 | Company website |

Directory discovery on the website found a folder that listed its own contents:

${code('bash', 'gobuster dir -u http://10.10.10.25 -w common.txt\n# /backup   (Status: 301)')}

## Attack chain
| Step | Phase | What happened | Finding | ATT&CK |
|------|-------|---------------|---------|--------|
| 1 | Recon | Found SSH and a web server | F-04 | T1046 |
| 2 | Enumeration | Found the open backup folder | F-01 | T1083 |
| 3 | Credential access | Read a password inside the backup | F-01 | T1552.001 |
| 4 | Initial access | Logged in over SSH as the deploy user | F-02 | T1078, T1021.004 |
| 5 | Privilege escalation | Used a sudo rule to become root | F-03 | T1548.003 |

The website scan led to a public backup. The backup held a database password, and the same password worked for the SSH account "deploy". That account could run one program as administrator, and that program can start other programs, which gave root. **Removing the public backup would have broken the chain at step 2.**

## Findings summary
| ID | Finding | Severity |
|----|---------|----------|
| F-01 | Website backup with a password is publicly downloadable | High |
| F-02 | Database password reused for SSH login | High |
| F-03 | Sudo rule allows the deploy user to become root | High |
| F-04 | Web server shows its exact version | Informational |

> [!NOTE] Each finding is High on its own. Chained together they give complete control, so the overall risk is Critical.

## Findings
### F-01: Website backup with a password is publicly downloadable

**Severity:** High
**Affected:** http://10.10.10.25/backup/
**CVSS:** 7.5 (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N)

#### Description
The web server lists the contents of the backup folder to anyone. The folder holds an archive of the website, including a configuration file with a database password in plain text.

#### Steps to reproduce
**Step 1.** Download the archive without logging in.

${code('bash', 'curl -O http://10.10.10.25/backup/site.tar.gz\ntar -xzf site.tar.gz')}

**Step 2.** Search the extracted files for the password.

${code('bash', 'grep -n "DB_PASS" site/config.php\n# 4: define("DB_PASS", "[REDACTED]");')}

#### Impact
Anyone who can reach the website gets the source code and a working password, with no account needed.

#### Remediation
Delete the archive from the web folder and change the password. Turn off directory listing (Options -Indexes). Store backups outside the web root and keep passwords out of source files.

#### References
CWE-548, CWE-530, MITRE ATT&CK T1552.001

### F-02: Database password reused for SSH login

**Severity:** High
**Affected:** SSH on 10.10.10.25, account "deploy"
**CVSS:** 8.8 (CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H)

#### Description
The password found in F-01 is also the login password of the Linux account "deploy", and SSH accepts password logins.

#### Steps to reproduce
**Step 1.** Log in with the password from F-01 and confirm the account.

${code('bash', 'ssh deploy@10.10.10.25\nid\n# uid=1001(deploy) gid=1001(deploy)')}

#### Impact
An outsider gets an interactive login on the server and can read everything that account can read.

#### Remediation
Give every service and person a unique password. Require SSH keys and set PasswordAuthentication to no.

#### References
CWE-1391, MITRE ATT&CK T1078

### F-03: Sudo rule allows the deploy user to become root

**Severity:** High
**Affected:** 10.10.10.25, sudo configuration for "deploy"
**CVSS:** 7.8 (CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H)

#### Description
The deploy account may run the find program as root without a password. find can start other programs, so the rule is equal to full root access.

#### Steps to reproduce
**Step 1.** List the sudo rights.

${code('bash', 'sudo -l\n# (root) NOPASSWD: /usr/bin/find')}

**Step 2.** Start a shell through find and confirm the new identity.

${code('bash', 'sudo find . -exec /bin/sh \\; -quit\nid\n# uid=0(root) gid=0(root)')}

#### Impact
Complete control of the server: all data, all accounts, and the ability to hide activity.

#### Remediation
Remove the sudo rule. If a task really needs root, allow one fixed script that the user cannot edit and that takes no free arguments.

#### References
CWE-250, MITRE ATT&CK T1548.003

### F-04: Web server shows its exact version

**Severity:** Informational
**Affected:** http://10.10.10.25
**CVSS:** not scored

#### Description
Response headers name the web server and its exact version.

#### Steps to reproduce
**Step 1.** Request the headers.

${code('bash', 'curl -I http://10.10.10.25\n# Server: Apache/2.4.52 (Ubuntu)')}

#### Impact
No direct access. It helps an attacker choose what to try.

#### Remediation
Set ServerTokens Prod and ServerSignature Off, and keep the server patched.

#### References
CWE-200

## Remediation roadmap
| When | Action | Fixes | Owner |
|------|--------|-------|-------|
| Immediately | Delete the public backup and change the password | F-01, F-02 | Web team |
| Immediately | Remove the find sudo rule | F-03 | System admins |
| Within 30 days | Move SSH to keys only | F-02 | System admins |
| Longer term | Hide version details and review backups regularly | F-04, F-01 | Web team |

## Cleanup
- [x] Deleted the downloaded copy of the backup at the end of the test
- [x] No files, accounts or keys were added to the server

## Appendix
Tools used: nmap, gobuster, curl, OpenSSH client. Full scan output is kept with the project files and is available on request.
`;

export const REPORT_GUIDE = `## Who reads it
A report has two readers. **Managers** read the executive summary and decide what to pay for. **Engineers** read the findings and fix them. Write each part for its reader.

> [!TIP] The report is the product. A client never sees your clever exploit, only how clearly you explain it.

## The order of a report
| Section | Answers |
|---------|---------|
| Document control | Who, when, which version |
| Executive summary | How bad is it and what do we do first |
| Scope and rules | What was allowed and what was not tested |
| Methodology | How you tested |
| Recon and enumeration | What you found out about the target |
| Attack chain | How the weaknesses connected |
| Findings summary | Every issue on one screen |
| Findings | Proof, impact and fix for each |
| Remediation roadmap | What to fix and in which order |
| Cleanup and appendix | What you removed, and raw detail |

Write them in this order: **findings first, executive summary last.**

## What to record while you test
Take notes as you go. You cannot screenshot a shell you already closed.

| Phase | Record |
|-------|--------|
| Recon | Targets, dates and times, public information, scan commands |
| Enumeration | Ports, versions, directories, users, including dead ends |
| Exploitation | Exact command, payload, response, screenshot |
| Post-exploitation | Account you got, how you proved it (id, hostname) |
| Privilege escalation | The misconfiguration, the command, proof of the new rights |
| Cleanup | Everything you created, so you can remove it |

## One finding, six questions
1. **Title:** what is wrong and where. "SQL injection in the login form", not "Web vulnerability".
2. **Severity:** how urgent.
3. **Description:** what is the weakness?
4. **Steps to reproduce:** could a stranger repeat it from your words alone?
5. **Impact:** so what? What does the business lose?
6. **Remediation:** the exact fix, then how to prevent it.

## Severity
| Rating | CVSS score | Meaning |
|--------|------------|---------|
| Critical | 9.0 to 10.0 | Fix now. Easy to exploit, very serious result |
| High | 7.0 to 8.9 | Fix very soon |
| Medium | 4.0 to 6.9 | Plan a fix. Needs conditions or has limited effect |
| Low | 0.1 to 3.9 | Fix when convenient |
| Informational | none | Good to know, no direct risk |

CVSS is a starting point. Adjust the rating for what the system is really worth, and say why.

## Telling the attack chain
Show how step A made step B possible. Use a table for the steps, then a short story, and end with the **one fix that would have stopped it**. MITRE ATT&CK IDs give each step a common name.

## Weak and strong writing
| Weak | Strong |
|------|--------|
| I hacked the server easily. | The tester gained root access from an unauthenticated position. |
| The password is bad. | The "deploy" account reuses the database password. |
| Update your software. | Upgrade Apache to the current vendor-supported release and set ServerTokens Prod. |
| This could maybe be dangerous. | An attacker can read every customer record. |
| Ran a scan, found stuff. | A full TCP scan found two open services: SSH (22) and HTTP (80). |

- Past tense for what you did, present tense for what is wrong now.
- Facts only. If you did not prove it, say "may" and say why you did not test it.
- Blame the system, never a person.

## Before you send it
- [ ] Executive summary makes sense to a non-technical reader
- [ ] Every finding has proof and a fix
- [ ] Passwords, hashes, keys and personal data are redacted
- [ ] IP addresses, names and dates are correct everywhere
- [ ] Nothing out of scope was touched, and limits are stated
- [ ] Read it aloud once and fixed the spelling

## How to practise
1. Read the **Sample report** tab and note how the chain is told.
2. Solve an easy room, then press **Start a practice report**.
3. Fill every {{blank}}, then press **Check report**.
4. Wait a day and read it as if you were the client.

> [!WARNING] Test only systems you own or have permission to test. Keep reports on active Hack The Box machines private, and never publish a client's report.
`;

// Splits a draft into headings and the text under them, ignoring "#" lines inside code blocks.
function sections(body) {
  const out = [{ level: 0, title: '', lines: [] }];
  let fenced = false;
  for (const line of body.split('\n')) {
    if (line.startsWith(FENCE)) fenced = !fenced;
    const m = !fenced && line.match(/^(#{2,3}) +(.*)/);
    if (m) out.push({ level: m[1].length, title: m[2].trim(), lines: [] });
    else out.at(-1).lines.push(line);
  }
  return out.map((s) => ({ ...s, text: s.lines.join('\n').trim() }));
}

const REQUIRED = ['Executive summary', 'Scope', 'Methodology', 'Attack chain', 'Findings summary', 'Remediation roadmap'];
const PARTS = ['Description', 'Steps to reproduce', 'Impact', 'Remediation'];
const isFinding = (s) => s.level === 3 && /^F-\d+/i.test(s.title);

export function nextFinding(body) {
  return Math.max(0, ...sections(body).filter(isFinding).map((s) => +s.title.match(/\d+/)[0])) + 1;
}

// Returns [passed, message] pairs. It checks structure, not whether the content is true.
export function checkReport(body) {
  const all = sections(body);
  const find = (name) => all.find((s) => s.level === 2 && s.title.toLowerCase().startsWith(name.toLowerCase()));
  const results = [];
  const add = (ok, good, bad) => results.push([ok, ok ? good : bad]);

  const missing = REQUIRED.filter((name) => !find(name));
  add(!missing.length, 'All main sections are there', `Missing section: ${missing.join(', ')}`);

  const blanks = (body.match(/\{\{[^{}]*\}\}/g) || []).length;
  add(!blanks, 'No blanks left to fill', `${blanks} {{blank}}${blanks === 1 ? '' : 's'} still to fill`);

  const summary = find('Executive summary')?.text || '';
  const words = summary.split(/\s+/).filter(Boolean).length;
  add(words >= 40 && words <= 350, 'Executive summary is a readable length', `Executive summary has ${words} words. Aim for 40 to 350`);
  add(!summary.includes(FENCE) && !/\b(nmap|gobuster|ffuf|metasploit|burp|sqlmap|hydra)\b/i.test(summary),
    'Executive summary is free of commands and tool names', 'Take commands and tool names out of the executive summary');

  const findings = all.filter(isFinding);
  add(findings.length > 0, `${findings.length} finding${findings.length === 1 ? '' : 's'} written`, 'No findings yet. Use "Add finding"');

  const table = find('Findings summary')?.text || '';
  for (const f of findings) {
    const id = f.title.match(/^F-\d+/i)[0];
    // The finding's own text runs until the next level 2 or 3 heading, so #### parts are inside it.
    const lacking = PARTS.filter((p) => {
      const part = f.text.split(/^#### +/m).find((x) => x.toLowerCase().startsWith(p.toLowerCase()));
      return !part || !part.slice(part.indexOf('\n') + 1).trim() || !part.includes('\n');
    });
    const severity = f.text.match(/^\*\*Severity:\*\* *(.*)$/m)?.[1].trim();
    if (!SEVERITIES.includes(severity)) lacking.unshift('a severity (Critical, High, Medium, Low or Informational)');
    if (!f.text.includes(FENCE) && !f.text.includes('](img:')) lacking.push('proof (a code block or screenshot)');
    if (!table.includes(id)) lacking.push('a row in the findings summary');
    add(!lacking.length, `${id} is complete`, `${id} needs ${lacking.join(', ')}`);
  }

  const secret = /(?<![a-z])(password|passwd|pwd|DB_PASS)(?:["']\s*,|["']?\s*[:=])\s*["']?(?!\[?REDACTED|\*|no\b|yes\b|\{\{)[^\s"'|]{4,}/i.test(body) ||
    /\b[a-f0-9]{32,}\b/i.test(body) || body.includes('PRIVATE KEY-----');
  add(!secret, 'No obvious unredacted password, hash or key', 'Possible password, hash or key. Replace it with [REDACTED]');
  return results;
}
