import { REPORT_TEMPLATE } from './report.js';

export const TRACKS = {
  secplus: { name: 'Security+', icon: '🛡️', color: 'var(--pink)' },
  thm: { name: 'TryHackMe', icon: '🧗', color: 'var(--coral)' },
  htb: { name: 'Hack The Box', icon: '📦', color: 'var(--lime)' },
  python: { name: 'Python', icon: '🐍', color: 'var(--cyan)' },
  report: { name: 'Reports', icon: '🧾', color: 'var(--amber)' },
  general: { name: 'General', icon: '✨', color: 'var(--violet)' },
};

const writeup = (platform) => `## 🎯 Target
- Name:
- Difficulty:
- IP:
- Date:

> [!NOTE] Only test machines you are authorised to test (${platform} labs count).

## 🔍 Recon
\`\`\`bash
nmap -sC -sV -oN scan.txt TARGET_IP
\`\`\`

| Port | Service | Version | Ideas |
|------|---------|---------|-------|
|      |         |         |       |

## 🕸️ Enumeration


## 💥 Initial access


## ⬆️ Privilege escalation


## 🚩 Flags
- [ ] User flag
- [ ] Root flag

## 🧠 What I learned


## 🛡️ How a defender would stop this

`;

export const TEMPLATES = {
  blank: { name: '📄 Blank note', track: 'general', body: '' },
  secplus: { name: '🛡️ Security+ topic', track: 'secplus', body: `## In plain words


## Key terms
| Term | Meaning | Example |
|------|---------|---------|
|      |         |         |

> [!EXAM] What would a scenario question ask about this?

## Real-world example


## Flashcards
Add one per line as  question :: answer  then press "Make cards".

` },
  thm: { name: '🧗 TryHackMe room', track: 'thm', body: writeup('TryHackMe') },
  htb: { name: '📦 Hack The Box machine', track: 'htb', body: writeup('Hack The Box') },
  python: { name: '🐍 Python lesson', track: 'python', body: `## Concept


## Example
\`\`\`python
def greet(name):
    return f"Hello, {name}!"

print(greet("hacker"))
\`\`\`

## Gotchas
> [!WARNING]

## Practice
- [ ] Rewrite the example from memory
- [ ] Use it in a small security script
` },
  report: { name: '🧾 Pentest report', track: 'report', title: 'Practice pentest report', body: REPORT_TEMPLATE },
  command: { name: '⌨️ Command / tool', track: 'general', body: `## What it does


## Syntax
\`\`\`bash

\`\`\`

## Flags I use
| Flag | Does |
|------|------|
|      |      |

## When to use it

` },
};

export const WELCOME = `# Welcome, future defender 👋

This is your notebook for Security+, TryHackMe, Hack The Box and Python.

> [!TIP] Press **＋ New** and pick a template. Everything saves automatically on this device.

## Things you can write
- **bold**, *italic*, ==highlight==, \`inline code\`
- [ ] Tick this box in the preview
- Callouts start with \`> [!TIP]\`, NOTE, WARNING, EXAM or FLAG

\`\`\`python
for port in [22, 80, 443]:
    print(f"checking port {port}")
\`\`\`

## Flashcards from notes
Write  question :: answer  on its own line, then press **Make cards**.

What does CIA stand for in security? :: Confidentiality, Integrity, Availability

> [!WARNING] Back up often (Settings → Export). Clearing browser data erases your notes.
`;

// Security+ V8: domain names and weights as listed on comptia.org (checked Dec 2026).
// The topic lines are study prompts, NOT CompTIA's numbered objectives.
// V7 (SY0-701) lines follow its numbered objectives, in shortened wording.
export const EXAMS = {
  v8: {
    name: 'V8 (SY0-801)',
    note: 'Launched 17 Nov 2026. Domain names and weights are CompTIA\'s; the topics under them are study prompts, so check them against the official objectives PDF.',
    domains: [
      ['General Security Concepts', 16, ['CIA triad, AAA and non-repudiation', 'Security control categories and types', 'Zero Trust', 'Cryptography: symmetric, asymmetric, hashing', 'PKI and certificates', 'Change management']],
      ['Threats, Vulnerabilities, and Attacks', 24, ['Threat actors and motivations', 'Social engineering, deepfakes, quishing', 'Malware types and indicators', 'Network, application and password attacks', 'Vulnerability types', 'AI and LLM threats', 'Mitigation techniques']],
      ['Security Architecture', 19, ['Cloud, on-premises and hybrid models', 'Segmentation, firewalls, IDS/IPS', 'SASE and Security Service Edge', 'Secure protocols and remote access', 'Data types, states and protection', 'Resilience, backups and recovery']],
      ['Security Operations', 27, ['Hardening and secure baselines', 'Asset management', 'Vulnerability management', 'Logging, monitoring and SIEM', 'Identity and access management', 'Automation and orchestration', 'Incident response', 'Digital forensics and data sources']],
      ['Security Program Management and Oversight', 14, ['Policies, standards and procedures', 'Risk management and BIA', 'Third-party risk', 'Compliance and privacy', 'Audits and penetration testing', 'Threat frameworks: ATT&CK, Kill Chain, Diamond', 'Security awareness']],
    ],
  },
  v7: {
    name: 'V7 (SY0-701)',
    note: 'The English exam retires 11 June 2027.',
    domains: [
      ['General Security Concepts', 12, ['1.1 Security controls', '1.2 Fundamental concepts: CIA, AAA, Zero Trust', '1.3 Change management', '1.4 Cryptographic solutions']],
      ['Threats, Vulnerabilities, and Mitigations', 22, ['2.1 Threat actors and motivations', '2.2 Threat vectors and attack surfaces', '2.3 Types of vulnerabilities', '2.4 Indicators of malicious activity', '2.5 Mitigation techniques']],
      ['Security Architecture', 18, ['3.1 Architecture models', '3.2 Securing enterprise infrastructure', '3.3 Protecting data', '3.4 Resilience and recovery']],
      ['Security Operations', 28, ['4.1 Securing computing resources', '4.2 Asset management', '4.3 Vulnerability management', '4.4 Alerting and monitoring', '4.5 Enterprise security capabilities', '4.6 Identity and access management', '4.7 Automation and orchestration', '4.8 Incident response', '4.9 Data sources for investigations']],
      ['Security Program Management and Oversight', 20, ['5.1 Security governance', '5.2 Risk management', '5.3 Third-party risk', '5.4 Compliance', '5.5 Audits and assessments', '5.6 Security awareness']],
    ],
  },
};

export const PATHS = {
  thm: ['Linux fundamentals', 'Windows fundamentals', 'Networking concepts', 'How the web works', 'Burp Suite basics', 'Nmap and enumeration', 'Metasploit basics', 'Privilege escalation', 'SOC and log analysis', 'Complete a capstone room'],
  htb: ['Starting Point: tier 0', 'Starting Point: tier 1', 'Starting Point: tier 2', 'Service enumeration', 'Web attacks', 'Linux privilege escalation', 'Windows privilege escalation', 'First easy machine without hints', 'Write a full report'],
  python: ['Variables and types', 'Strings and f-strings', 'Lists, tuples, dicts, sets', 'if / for / while', 'Functions', 'Files and exceptions', 'Modules and pip', 'Classes', 'Regular expressions', 'Sockets and networking', 'HTTP requests', 'Build a log parser'],
};

const deck = (name, pairs) => pairs.map(([front, back], i) => ({ id: `seed-${name.replace(/\W/g, '')}-${i}`, deck: name, front, back, updated: 0, due: '', interval: 0, ease: 2.5 }));

export const STARTER_CARDS = [
  ...deck('Security+', [
    ['What is the CIA triad?', 'Confidentiality, Integrity, Availability'],
    ['What does AAA stand for?', 'Authentication, Authorization, Accounting'],
    ['Symmetric vs asymmetric encryption?', 'Symmetric uses one shared key; asymmetric uses a public/private key pair'],
    ['What does hashing provide?', 'Integrity: a one-way fingerprint of data'],
    ['Why salt a password hash?', 'Identical passwords get different hashes, which defeats precomputed rainbow tables'],
    ['What is non-repudiation?', 'Proof that someone cannot deny an action, e.g. via a digital signature'],
    ['IDS vs IPS?', 'IDS detects and alerts; IPS sits inline and can block'],
    ['What is least privilege?', 'Give only the access needed to do the job'],
    ['RTO vs RPO?', 'RTO: how fast to restore. RPO: how much data loss (time) is acceptable'],
    ['Formula for ALE?', 'ALE = SLE × ARO'],
    ['What is a zero-day?', 'A vulnerability exploited before a fix is available'],
    ['Incident response order (V7)?', 'Preparation, Detection, Analysis, Containment, Eradication, Recovery, Lessons learned'],
  ]),
  ...deck('Ports', [
    ['Port 21', 'FTP'], ['Port 22', 'SSH / SFTP'], ['Port 23', 'Telnet'], ['Port 25', 'SMTP'], ['Port 53', 'DNS'],
    ['Port 80', 'HTTP'], ['Port 443', 'HTTPS'], ['Port 445', 'SMB'], ['Port 389', 'LDAP'], ['Port 636', 'LDAPS'], ['Port 3389', 'RDP'], ['Port 3306', 'MySQL'],
  ]),
  ...deck('Linux', [
    ['List all files including hidden, with details', 'ls -la'],
    ['Find SUID binaries', 'find / -perm -4000 -type f 2>/dev/null'],
    ['Show what you may run with sudo', 'sudo -l'],
    ['Show listening ports', 'ss -tulpn'],
    ['Search text recursively in files', 'grep -rn "text" .'],
  ]),
  ...deck('Python', [
    ['Mutable or immutable: list vs tuple?', 'List is mutable; tuple is immutable'],
    ['What does len({1, 1, 2}) return?', '2, because sets drop duplicates'],
    ['Safely read a file', 'with open(path) as f: data = f.read()'],
    ['What does s[::-1] do?', 'Reverses the string'],
    ['Get a dict value with a fallback', 'd.get(key, default)'],
  ]),
];

export const CHEATS = [
  ['🐧 Linux', [['pwd', 'Print current directory'], ['ls -la', 'List everything with permissions'], ['cd ..', 'Go up one folder'], ['cat file', 'Show file contents'], ['grep -rn "x" .', 'Search recursively'], ['find / -name "*.txt" 2>/dev/null', 'Find files by name'], ['chmod +x file', 'Make executable'], ['sudo -l', 'List your sudo rights'], ['ps aux', 'All processes'], ['ss -tulpn', 'Listening ports'], ['tail -f /var/log/auth.log', 'Watch login log']]],
  ['🔍 Nmap', [['nmap -sC -sV IP', 'Default scripts and versions'], ['nmap -p- IP', 'All 65535 TCP ports'], ['nmap -sU --top-ports 50 IP', 'Common UDP ports'], ['nmap -sn 10.0.0.0/24', 'Host discovery only'], ['nmap -O IP', 'Guess operating system'], ['nmap -oN out.txt IP', 'Save results']]],
  ['🌐 Web', [['curl -I URL', 'Response headers'], ['gobuster dir -u URL -w wordlist', 'Find hidden paths'], ['ffuf -u URL/FUZZ -w wordlist', 'Fuzz paths'], ['whatweb URL', 'Identify technologies'], ['/robots.txt', 'Check disallowed paths']]],
  ['🔑 Hashes (labs)', [['hashid HASH', 'Identify hash type'], ['john --wordlist=rockyou.txt hashes', 'Dictionary attack'], ['hashcat -m 0 hashes rockyou.txt', 'Crack MD5'], ['sha256sum file', 'Verify file integrity']]],
  ['🪟 Windows', [['whoami /priv', 'Your privileges'], ['ipconfig /all', 'Network configuration'], ['netstat -ano', 'Connections with process IDs'], ['net user', 'List users'], ['systeminfo', 'OS and patch details']]],
  ['🚪 Ports', [['20/21', 'FTP'], ['22', 'SSH'], ['23', 'Telnet'], ['25 / 587', 'SMTP'], ['53', 'DNS'], ['67/68', 'DHCP'], ['80 / 443', 'HTTP / HTTPS'], ['88', 'Kerberos'], ['110 / 143', 'POP3 / IMAP'], ['161/162', 'SNMP'], ['389 / 636', 'LDAP / LDAPS'], ['445', 'SMB'], ['514', 'Syslog'], ['3389', 'RDP']]],
  ['🐍 Python', [['f"{x:.2f}"', 'Format two decimals'], ['[x*2 for x in nums]', 'List comprehension'], ['for i, v in enumerate(xs):', 'Index and value'], ['"a,b".split(",")', 'Split a string'], ['with open("f") as fh:', 'Auto-closing file'], ['try: ... except ValueError:', 'Handle errors'], ['import re; re.findall(p, s)', 'Regex search'], ['import hashlib', 'Hashing'], ['python3 -m venv .venv', 'Create a virtual environment'], ['python3 -m http.server', 'Quick file server']]],
];

export const SNIPPETS = {
  'Hello & loops': 'name = "hacker"\nfor i in range(1, 4):\n    print(f"{i}. Hello, {name}!")\n',
  'Password checker': 'def strength(pw):\n    checks = [\n        len(pw) >= 12,\n        any(c.isupper() for c in pw),\n        any(c.islower() for c in pw),\n        any(c.isdigit() for c in pw),\n        any(not c.isalnum() for c in pw),\n    ]\n    return sum(checks)\n\nfor pw in ["abc", "Summer2026", "C0rrect-Horse-Battery!"]:\n    print(pw, "->", strength(pw), "/ 5")\n',
  'Log parser': 'import re\nfrom collections import Counter\n\nlog = """\nFailed password for root from 10.0.0.5\nFailed password for admin from 10.0.0.5\nAccepted password for sam from 10.0.0.9\nFailed password for root from 10.0.0.7\n"""\n\nips = re.findall(r"Failed password for \\w+ from ([\\d.]+)", log)\nfor ip, n in Counter(ips).most_common():\n    print(ip, n)\n',
  'Hashing': 'import hashlib\n\nfor word in ["password", "Password"]:\n    print(word, hashlib.sha256(word.encode()).hexdigest())\n',
  'Caesar cipher': 'def caesar(text, shift):\n    out = ""\n    for c in text:\n        if c.isalpha():\n            base = ord("A") if c.isupper() else ord("a")\n            c = chr((ord(c) - base + shift) % 26 + base)\n        out += c\n    return out\n\nsecret = caesar("Attack at dawn", 3)\nprint(secret)\nprint(caesar(secret, -3))\n',
};
