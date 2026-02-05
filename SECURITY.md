# Security Policy

## Supported Versions

We release patches for security vulnerabilities for the following versions:

| Version | Supported          |
| ------- | ------------------ |
| latest  | :white_check_mark: |

## Reporting a Vulnerability

We take the security of Star Defender seriously. If you believe you have found a security vulnerability, please report it to us as described below.

### Please Do Not

- **Do not** open a public GitHub issue for security vulnerabilities
- **Do not** publicly disclose the vulnerability until it has been addressed

### How to Report

1. **Report via [GitHub Security Advisories](https://github.com/mansour-90/StarDefender-Alpha/security/advisories/new)** (recommended), or contact **@mansour-90**.
2. Include the following information:
   - Type of vulnerability (XSS, injection, etc.)
   - Full paths of source file(s) related to the vulnerability
   - Location of the affected source code (tag/branch/commit)
   - Step-by-step instructions to reproduce the issue
   - Proof-of-concept or exploit code (if possible)
   - Impact of the issue

### What to Expect

- You will receive a response within 48 hours acknowledging your report
- We will investigate the issue and determine its severity
- We will work on a fix and release it as soon as possible
- You will be credited for the discovery (unless you prefer to remain anonymous)

## Security Best Practices

### For Users

1. **Keep dependencies updated**

   ```bash
   npm audit
   npm update
   ```

2. **Use environment variables** for sensitive data
   - Never commit `.env` files
   - Use `.env.example` as a template

3. **Enable Firebase security rules**
   - See [DEPLOYMENT.md](./DEPLOYMENT.md) for recommended rules
   - Regularly review and update rules

4. **Use HTTPS** in production
   - Always deploy with SSL/TLS enabled
   - Configure your hosting platform for HTTPS

5. **Implement CSP headers**
   - Configure Content Security Policy
   - See deployment guide for recommended policies

### For Developers

1. **Input validation**
   - Validate all user inputs
   - Sanitize data before storing in Firestore

2. **Dependency management**
   - Regularly run `npm audit`
   - Keep dependencies up to date
   - Review dependency changes before updating

3. **Code review**
   - All PRs should be reviewed
   - Look for potential security issues
   - Run linters and type checkers

4. **Secure Firebase integration**
   - Use environment variables for config
   - Implement proper security rules
   - Rate limit Firestore operations

5. **Error handling**
   - Don't expose sensitive information in error messages
   - Use error boundaries to catch React errors
   - Log errors securely without exposing credentials

## Known Security Considerations

### Firebase API Keys

Firebase API keys in the client are **not** secret keys. They identify your Firebase project but do not grant access to resources. Access is controlled by:

1. **Firestore Security Rules** - Control read/write access
2. **Firebase Authentication** - Verify user identity (if implemented)
3. **App Check** - Verify requests come from your app (recommended for production)

### Client-Side State

Game state is managed client-side. For competitive leaderboards, consider:

1. Implementing Firebase Authentication
2. Using Cloud Functions to validate scores
3. Implementing server-side game logic for critical operations

### Cross-Site Scripting (XSS)

The app uses React, which provides built-in XSS protection by escaping values. Additional measures:

1. CSP headers configured
2. No use of `dangerouslySetInnerHTML`
3. Input validation on user-provided data (player names)

## Vulnerability Disclosure Timeline

1. **Day 0**: Vulnerability reported
2. **Day 1-2**: Initial response and acknowledgment
3. **Day 3-7**: Investigation and fix development
4. **Day 7-14**: Testing and validation of fix
5. **Day 14**: Public disclosure and patch release

## Security Updates

Security updates will be:

1. Released as soon as possible after validation
2. Announced in the repository
3. Documented in the CHANGELOG
4. Tagged with version bump

## Contact

For security-related inquiries, report via [GitHub Security Advisories](https://github.com/mansour-90/StarDefender-Alpha/security/advisories/new) or contact **@mansour-90**.

---

Thank you for helping keep Star Defender and its users safe!
