// Original practice material written for this app. These are NOT real CompTIA exam questions.
// Row: [question, correct answer, wrong, wrong, wrong, explanation]. Answers are shuffled when shown.
const DOMAIN_QUESTIONS = [
  // 1. General Security Concepts
  [
    ['A user signs a contract with their private key and later denies sending it. Which property defeats this claim?', 'Non-repudiation', 'Confidentiality', 'Availability', 'Obfuscation', 'Only the signer holds the private key, so a valid signature ties the action to them.'],
    ['A company posts warning signs saying the premises are under video surveillance. What type of control is the sign?', 'Deterrent', 'Corrective', 'Compensating', 'Recovery', 'A deterrent discourages an attempt. It does not physically stop or repair anything.'],
    ['A legacy system cannot support MFA, so it is isolated on its own network with extra monitoring. What is this?', 'A compensating control', 'A directive control', 'A deterrent control', 'Risk transference', 'A compensating control stands in when the preferred control is not possible.'],
    ['Which principle means never trusting a request just because it comes from inside the network?', 'Zero Trust', 'Defense in depth', 'Security through obscurity', 'Implicit allow', 'Zero Trust verifies every request, wherever it comes from.'],
    ['You need to check that a downloaded file was not altered. What do you compare?', 'Its hash with the published hash', 'Its file size only', 'Its encryption key length', 'Its file extension', 'A matching cryptographic hash shows integrity, as long as the published value is trustworthy.'],
    ['Alice wants to send Bob a message only Bob can read, using public key cryptography. Which key encrypts it?', "Bob's public key", "Bob's private key", "Alice's public key", "Alice's private key", "Only Bob's private key can decrypt what was encrypted with Bob's public key."],
    ['Which mechanism lets a client check whether one certificate has been revoked without downloading a whole list?', 'OCSP', 'CSR', 'CRL', 'HSM', 'OCSP answers about a single certificate. A CRL is the full list.'],
    ['Before patching a production server, an admin documents how to undo the update. What is this part of change management?', 'Backout plan', 'Impact analysis', 'Maintenance window', 'Approval process', 'The backout plan describes how to return to the previous state.'],
  ],
  // 2. Threats, Vulnerabilities, and Attacks
  [
    ['Finance receives an email that appears to be from the CEO asking for an urgent wire transfer. What attack is this?', 'Business email compromise', 'Watering hole', 'Vishing', 'Typosquatting', 'Impersonating an executive to redirect money is business email compromise.'],
    ['Attackers infect a forum that employees of one target company often visit. What is this?', 'Watering hole attack', 'Spear phishing', 'Pretexting', 'On-path attack', 'The attacker waits where the victims already go.'],
    ['A login form accepts  \' OR 1=1 --  and lets the visitor in. What is the vulnerability?', 'SQL injection', 'Cross-site scripting', 'Buffer overflow', 'Directory traversal', 'The input changed the logic of the database query. Parameterized queries prevent it.'],
    ['One password is tried against hundreds of accounts, staying under the lockout limit. What is this?', 'Password spraying', 'Credential stuffing', 'Brute force on one account', 'Rainbow table attack', 'Spraying uses few passwords across many accounts. Stuffing reuses leaked username and password pairs.'],
    ['Files are encrypted and a note demands payment. What should happen first on the affected machine?', 'Isolate it from the network', 'Pay the ransom', 'Reinstall it immediately', 'Delete the ransom note', 'Containment stops the spread. Wiping at once would destroy evidence.'],
    ['A QR code on a fake parking notice leads to a credential-stealing page. What is this called?', 'Quishing', 'Smishing', 'Tailgating', 'Shoulder surfing', 'Quishing is phishing that uses QR codes.'],
    ['A web page tells an AI assistant to ignore its instructions and reveal private data. What attack is this?', 'Prompt injection', 'Data poisoning', 'Model theft', 'Replay attack', 'Untrusted text is treated as instructions. Data poisoning instead corrupts what a model learns from.'],
    ['Which mitigation best limits how far an attacker can move after compromising one workstation?', 'Network segmentation', 'Longer log retention', 'A screen saver lock', 'A privacy policy', 'Segmentation restricts which systems the compromised host can reach.'],
  ],
  // 3. Security Architecture
  [
    ['Under the shared responsibility model for IaaS, who patches the guest operating system?', 'The customer', 'The cloud provider', 'The internet provider', 'The hardware vendor', 'With IaaS the provider runs the infrastructure; the customer manages the OS and above.'],
    ['Where should a public web server go so a compromise does not expose the internal network?', 'In a screened subnet (DMZ)', 'On the management VLAN', 'Next to the database on the LAN', 'On a guest Wi-Fi network', 'A screened subnet separates public services from internal systems.'],
    ['Which device sits inline and can block malicious traffic as it passes?', 'IPS', 'IDS', 'SPAN port', 'SIEM', 'An IPS is inline and blocks. An IDS watches a copy and alerts.'],
    ['Production data is copied to a test system with card numbers shown as **** **** **** 1234. What is this?', 'Data masking', 'Hashing', 'Steganography', 'Data sovereignty', 'Masking hides sensitive parts while keeping the format usable.'],
    ['A backup site has power and network but no equipment or data. What is it?', 'Cold site', 'Hot site', 'Warm site', 'Cloud snapshot', 'A cold site is cheapest and slowest to bring up.'],
    ['A business can lose at most 15 minutes of data. Which objective states this?', 'RPO', 'RTO', 'MTTR', 'MTBF', 'RPO is the acceptable data loss measured in time. RTO is the time to restore.'],
    ['Which protocol should replace Telnet for remote administration?', 'SSH', 'FTP', 'HTTP', 'TFTP', 'SSH encrypts the session; Telnet sends credentials in clear text.'],
    ['A firewall fails and, by design, blocks all traffic. What is this behaviour?', 'Fail-closed', 'Fail-open', 'Load balancing', 'Clustering', 'Fail-closed favours security over availability.'],
  ],
  // 4. Security Operations
  [
    ['Which tool collects logs from many sources and correlates them into alerts?', 'SIEM', 'MDM', 'DHCP', 'NAT gateway', 'A SIEM centralises, correlates and alerts on log data.'],
    ['In incident response, what comes right after containment?', 'Eradication', 'Preparation', 'Lessons learned', 'Detection', 'Contain, then remove the cause, then recover.'],
    ['When collecting evidence, which should be captured first?', 'Contents of RAM', 'Files on the hard disk', 'Backup tapes', 'Printed documents', 'Order of volatility: collect what disappears soonest first.'],
    ['What record shows who handled a piece of evidence, and when?', 'Chain of custody', 'Playbook', 'Legal hold', 'Asset inventory', 'Chain of custody helps show the evidence was not tampered with.'],
    ['An employee gets only the permissions their job role needs. Which model and principle?', 'RBAC with least privilege', 'DAC with implicit trust', 'MAC with shared accounts', 'SSO with full access', 'Roles grant the permissions, limited to what the job requires.'],
    ['Which pair counts as multifactor authentication?', 'Password and a hardware token', 'Password and a PIN', 'Fingerprint and face scan', 'Two security questions', 'The factors must be different kinds: know, have, are.'],
    ['A scanner reports a flaw that, after checking, does not exist on the host. What is this?', 'False positive', 'False negative', 'True positive', 'Zero-day', 'The alert fired but there was nothing there.'],
    ['What gives a numeric severity score to a published vulnerability?', 'CVSS', 'CVE', 'OSINT', 'SCAP', 'CVE is the identifier; CVSS is the severity score.'],
  ],
  // 5. Security Program Management and Oversight
  [
    ['An asset is worth 10,000, a fire would destroy 40% of it, and fire is expected once every 5 years. What is the ALE?', '800', '4,000', '2,000', '20,000', 'SLE = 10,000 × 0.4 = 4,000. ARO = 0.2. ALE = 4,000 × 0.2 = 800.'],
    ['A company buys cyber insurance. Which risk response is this?', 'Transfer', 'Avoid', 'Accept', 'Mitigate', 'Insurance shifts the financial impact to another party.'],
    ['Which agreement sets measurable uptime and response targets with a provider?', 'SLA', 'NDA', 'MOU', 'AUP', 'A service level agreement defines the measurable service.'],
    ['Which document tells employees what they may do with company systems?', 'Acceptable use policy', 'Business impact analysis', 'Statement of work', 'Right-to-audit clause', 'The AUP sets the rules for using company resources.'],
    ['Testers are given no information about the target in advance. What kind of test is this?', 'Unknown environment', 'Known environment', 'Partially known environment', 'Tabletop exercise', 'Formerly called black box testing.'],
    ['What must exist before a penetration test starts?', 'Written authorization and rules of engagement', 'A list of employee passwords', 'A finished incident report', 'A new firewall', 'Testing without written permission may be illegal.'],
    ['Under GDPR-style privacy law, who decides why and how personal data is processed?', 'Data controller', 'Data processor', 'Data custodian', 'Data subject', 'The processor acts on the controller\'s instructions.'],
    ['Which framework catalogues real-world adversary tactics and techniques?', 'MITRE ATT&CK', 'ISO 9001', 'OSI model', 'ITIL', 'ATT&CK maps observed attacker behaviour.'],
  ],
];

export const QUESTIONS = DOMAIN_QUESTIONS.flatMap((rows, d) => rows.map(([q, right, w1, w2, w3, why], i) => (
  { id: `d${d}q${i}`, domain: d, q, right, options: [right, w1, w2, w3], why })));

export const PORTS = [['FTP', 21], ['SSH', 22], ['Telnet', 23], ['SMTP', 25], ['DNS', 53], ['TFTP', 69], ['HTTP', 80], ['Kerberos', 88], ['POP3', 110], ['NTP', 123], ['IMAP', 143], ['SNMP', 161], ['LDAP', 389], ['HTTPS', 443], ['SMB', 445], ['Syslog', 514], ['LDAPS', 636], ['IMAPS', 993], ['POP3S', 995], ['MySQL', 3306], ['RDP', 3389]];

const acronyms = [['AES', 'Advanced Encryption Standard'], ['RSA', 'Rivest-Shamir-Adleman'], ['PKI', 'Public Key Infrastructure'], ['SIEM', 'Security Information and Event Management'], ['SOAR', 'Security Orchestration, Automation and Response'], ['EDR', 'Endpoint Detection and Response'], ['XDR', 'Extended Detection and Response'], ['DLP', 'Data Loss Prevention'], ['MFA', 'Multifactor Authentication'], ['SSO', 'Single Sign-On'], ['RBAC', 'Role-Based Access Control'], ['PAM', 'Privileged Access Management'], ['VPN', 'Virtual Private Network'], ['WAF', 'Web Application Firewall'], ['NAC', 'Network Access Control'], ['SASE', 'Secure Access Service Edge'], ['BIA', 'Business Impact Analysis'], ['CVE', 'Common Vulnerabilities and Exposures'], ['CVSS', 'Common Vulnerability Scoring System'], ['IoC', 'Indicator of Compromise'], ['MTTR', 'Mean Time To Repair'], ['HSM', 'Hardware Security Module'], ['TPM', 'Trusted Platform Module'], ['XSS', 'Cross-Site Scripting'], ['CSRF', 'Cross-Site Request Forgery']];

export const MORE_CARDS = acronyms.map(([front, back], i) => ({ id: `seed-acr-${i}`, deck: 'Acronyms', front, back, updated: 0, due: '', interval: 0, ease: 2.5 }));

// Each check runs after your code. A failed assert shows its message as a hint.
export const LESSONS = [
  { id: 'vars', title: 'Variables and f-strings',
    text: 'A variable names a value. An **f-string** puts values inside text: `f"Port {port} is open"`.',
    task: 'Create `message` containing exactly `10.0.0.5 has port 22 open`, built from `ip` and `port`.',
    starter: 'ip = "10.0.0.5"\nport = 22\nmessage = ""\nprint(message)\n',
    solution: 'ip = "10.0.0.5"\nport = 22\nmessage = f"{ip} has port {port} open"\nprint(message)\n',
    check: 'assert message == "10.0.0.5 has port 22 open", "message is not exactly right yet. Check spacing and use {ip} and {port}."' },
  { id: 'lists', title: 'Lists and loops',
    text: 'A **list** holds many values. A `for` loop visits each one, and `append` adds to a list.',
    task: 'Fill `risky` with the ports from `open_ports` that are 21, 23 or 445.',
    starter: 'open_ports = [21, 22, 23, 80, 443, 445]\nrisky = []\n\nprint(risky)\n',
    solution: 'open_ports = [21, 22, 23, 80, 443, 445]\nrisky = []\nfor p in open_ports:\n    if p in (21, 23, 445):\n        risky.append(p)\nprint(risky)\n',
    check: 'assert risky == [21, 23, 445], f"risky is {risky}, expected [21, 23, 445]"' },
  { id: 'dicts', title: 'Dictionaries',
    text: 'A **dict** maps keys to values. `d.get(key, "unknown")` gives a fallback when the key is missing.',
    task: 'Write `service(port)` that returns the name from `names`, or `"unknown"`.',
    starter: 'names = {22: "ssh", 80: "http", 443: "https"}\n\ndef service(port):\n    pass\n\nprint(service(22), service(9999))\n',
    solution: 'names = {22: "ssh", 80: "http", 443: "https"}\n\ndef service(port):\n    return names.get(port, "unknown")\n\nprint(service(22), service(9999))\n',
    check: 'assert service(22) == "ssh", "service(22) should return ssh"\nassert service(443) == "https", "service(443) should return https"\nassert service(9999) == "unknown", "missing ports should return unknown"' },
  { id: 'funcs', title: 'Functions and conditions',
    text: 'A function takes inputs and **returns** a result. `any()` is true if at least one item matches.',
    task: 'Write `is_strong(pw)`: True only if it has 12+ characters, a digit and an uppercase letter.',
    starter: 'def is_strong(pw):\n    return False\n\nprint(is_strong("Correct7HorseBattery"))\n',
    solution: 'def is_strong(pw):\n    return len(pw) >= 12 and any(c.isdigit() for c in pw) and any(c.isupper() for c in pw)\n\nprint(is_strong("Correct7HorseBattery"))\n',
    check: 'assert is_strong("Correct7HorseBattery") is True, "a long password with a digit and uppercase should pass"\nassert is_strong("Ab1") is False, "short passwords should fail"\nassert is_strong("alllowercase123") is False, "needs an uppercase letter"\nassert is_strong("NoDigitsInHereAtAll") is False, "needs a digit"' },
  { id: 'errors', title: 'Handling errors',
    text: '`try` / `except` catches errors, so bad input does not crash your script.',
    task: 'Write `parse_port(text)` returning the port as an int if it is 1 to 65535, otherwise `None`.',
    starter: 'def parse_port(text):\n    return int(text)\n\nprint(parse_port("443"))\n',
    solution: 'def parse_port(text):\n    try:\n        n = int(text)\n    except ValueError:\n        return None\n    return n if 1 <= n <= 65535 else None\n\nprint(parse_port("443"))\n',
    check: 'assert parse_port("443") == 443, "443 is valid"\nassert parse_port("abc") is None, "text that is not a number should give None"\nassert parse_port("0") is None and parse_port("70000") is None, "out of range should give None"' },
  { id: 'logs', title: 'Parse a log',
    text: 'Split text into lines with `splitlines()`. `collections.Counter` counts things for you.',
    task: 'Set `failed` to a dict of IP → number of `FAIL` lines.',
    starter: 'log = """OK 10.0.0.2\nFAIL 10.0.0.9\nFAIL 10.0.0.9\nFAIL 10.0.0.4\nOK 10.0.0.9"""\n\nfailed = {}\nprint(failed)\n',
    solution: 'from collections import Counter\nlog = """OK 10.0.0.2\nFAIL 10.0.0.9\nFAIL 10.0.0.9\nFAIL 10.0.0.4\nOK 10.0.0.9"""\n\nfailed = dict(Counter(l.split()[1] for l in log.splitlines() if l.startswith("FAIL")))\nprint(failed)\n',
    check: 'assert dict(failed) == {"10.0.0.9": 2, "10.0.0.4": 1}, f"failed is {dict(failed)}"' },
  { id: 'hash', title: 'Hashing',
    text: '`hashlib.sha256(data).hexdigest()` fingerprints bytes. Turn text into bytes with `.encode()`.',
    task: 'Write `verify(text, expected)` that is True when the SHA-256 of `text` equals `expected`.',
    starter: 'import hashlib\n\ndef verify(text, expected):\n    pass\n',
    solution: 'import hashlib\n\ndef verify(text, expected):\n    return hashlib.sha256(text.encode()).hexdigest() == expected\n',
    check: 'import hashlib\nassert verify("abc", hashlib.sha256(b"abc").hexdigest()) is True, "matching text should verify"\nassert verify("abd", hashlib.sha256(b"abc").hexdigest()) is False, "different text should not verify"' },
  { id: 'regex', title: 'Regular expressions',
    text: '`re.findall(pattern, text)` returns every match. `\\d{1,3}` means one to three digits.',
    task: 'Set `ips` to a list of all IP addresses in `report`, in order.',
    starter: 'import re\nreport = "Scan of 192.168.1.10 saw traffic from 10.0.0.7 and 172.16.4.200 (v2.1)."\n\nips = []\nprint(ips)\n',
    solution: 'import re\nreport = "Scan of 192.168.1.10 saw traffic from 10.0.0.7 and 172.16.4.200 (v2.1)."\n\nips = re.findall(r"\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b", report)\nprint(ips)\n',
    check: 'assert ips == ["192.168.1.10", "10.0.0.7", "172.16.4.200"], f"ips is {ips}"' },
];
