# CareSync — Healthcare Coordination Platform

CareSync is an enterprise-grade multi-specialty healthcare coordination system designed to unify clinical encounters, diagnostics, and patient management into a secure, HIPAA-aligned platform.

## Architecture Overview

CareSync employs a **Modular Monolith** architecture built with **NestJS**, **PostgreSQL**, and **Redis**, strictly adhering to Domain-Driven Design (DDD) principles and Clean Architecture.

```mermaid
flowchart TD
    Client["Client Web App (React / Vite)"]

    subgraph Security["Security & API Perimeter"]
        Guards["JwtAuthGuard • SessionLockGuard (15m) • RolesGuard"]
        AuditInt["Global AuditInterceptor"]
        Guards --> AuditInt
    end

    subgraph CoreModules["Domain Services"]
        AuthMod["Authentication & Users"]
        PatMod["Patients & Encrypted PHI"]
        ApptMod["Appointments & Scheduling"]
        ConsMod["Consultations & Notes"]
        DiagMod["Diagnostics & Lab Orders"]
        CorrMod["Safe Record Corrections"]
        AuditMod["Immutable Audit Store"]
    end

    subgraph Persistence["Storage & Infrastructure"]
        DB[("PostgreSQL 16+ Primary Database")]
        Redis[("Redis 7+ Session Cache & TTL")]
    end

    Client --> Security
    AuditInt --> CoreModules
    CoreModules --> Persistence
```

## Core Security & Compliance Highlights

- **AES-256-GCM PHI Encryption**: Field-level encryption for all sensitive patient data at rest (`iv:auth_tag:ciphertext`).
- **15-Minute Workstation Auto-Lock**: Redis sliding-window session tracking; locks inactive terminals after 900s of inactivity (`HTTP 423 Locked`).
- **Append-Only Clinical Corrections**: Prevents destructive updates to finalized medical notes, preserving full audit history.
- **HIPAA Audit Logging**: Tamper-proof recording of sensitive data queries, record creations, and unauthorized access attempts.
- **Role-Based Access Control (RBAC)**: Strict principle of least privilege across Receptionist, Physician, Lab User, and Administrator roles.

## Tech Stack

- **Runtime**: Node.js v24+, TypeScript
- **Framework**: NestJS 11
- **Database**: PostgreSQL 16 with TypeORM
- **Cache & Session Store**: Redis 7
- **Password Hashing**: Argon2id
- **Containerization**: Docker Compose

## Quick Start (Local Setup)

### Prerequisites
- Node.js 20+
- PostgreSQL 16+ (via Docker Compose or Neon Cloud `DATABASE_URL`)
- Redis 7+ (optional — falls back to in-memory store in development if Redis is not running)

### 1. Clone & Configure Environment
```bash
git clone https://github.com/HarrisDev30/caresync_v2.git
cd caresync_v2
cp backend/.env.example backend/.env
```
*(If using Neon or a remote PostgreSQL database, add `DATABASE_URL=...` to `backend/.env`. Otherwise, start local PostgreSQL & Redis with `docker compose up -d`.)*

### 2. Start the Backend API (Port 3000)
```bash
cd backend
npm install
npm run seed
npm run start:dev
```
- API Base URL: `http://localhost:3000/api/v1`
- Swagger Docs: `http://localhost:3000/api/docs`

### 3. Start the Frontend App (Port 3001)
```bash
cd frontend
npm install
npm run dev
```
- Clinical Dashboard: `http://localhost:3001`

### Default Demo Accounts (Password: `CareSync@2026!`)
| Role | Email |
|---|---|
| Physician | `sarah.chen@caresync.org` |
| Triage Nurse | `joyce.ramirez@caresync.org` |
| Receptionist | `maria.santos@caresync.org` |
| Laboratory User | `elena.rostova@caresync.org` |
| Administrator | `admin@caresync.org` |
