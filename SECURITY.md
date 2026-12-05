# Security policy

Grammage stores nothing about its users. Labels are encoded in their own URL fragment, which browsers never send to a server, and the API computes results without saving them.

If you find a vulnerability, please do not open a public issue. Use GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"). I aim to reply within five working days.

In scope: the Worker in `worker/`, the label codec in `src/lib/engine/codec.ts`, and anything that lets one label or request affect another visitor.
