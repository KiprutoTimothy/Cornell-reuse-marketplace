# Cornell Reuse Marketplace

A student-focused marketplace designed to promote reuse, reduce move-out waste, and connect Cornell students with local donation and recycling resources.

## 1. Project Overview

Each semester, Cornell students move in and out of housing, often leaving behind usable items such as furniture, appliances, and household essentials.

The Cornell Reuse Marketplace aims to address this problem by providing a centralized platform where students can list unwanted items, discover available secondhand goods, and find appropriate donation or recycling resources in the Cornell and Ithaca area.

### Project Objectives

- Reduce the disposal of reusable items during student move-in and move-out.
- Make it easier for students to exchange unwanted items.
- Help students find affordable secondhand goods.
- Connect students with verified local donation and recycling programs.

## 2. Core Features

### Marketplace

- **Marketplace Browsing:** View items listed by other students.
- **Listing Creation:** Create listings with item descriptions and relevant details.
- **Search and Filtering:** Find items through keywords and categories.
- **Listing Management:** Update and manage existing listings.
- **User Authentication:** Register, log in, and access account-specific features.
- **Seller Contact:** Allow interested buyers to contact sellers.

### Donation Resources

- **Resource Directory:** Browse local donation and recycling organizations.
- **Item Classification:** Match items to suitable donation or recycling options.
- **Resource Information:** View accepted items, locations, operating hours, eligibility restrictions, and contact information.
- **Resource Filtering:** Filter resources by item category.
- **External Links:** Access organization websites and contact information.

## 3. Technology Stack

The backend stack is confirmed. Frontend and authentication are still to be decided.

| Component | Technology |
|---|---|
| Frontend | TBD |
| UI Styling | TBD |
| Backend | Node.js + Express 5 (JavaScript) |
| Database | SQLite via Prisma 6 (ORM) |
| Authentication | TBD |
| API Architecture | REST API (JSON) |
| Testing (backend) | Jest + Supertest |
| Version Control | Git + GitHub |
| Hosting/Deployment | Local development; deployment optional |

## 4. Repository Structure

```text
cornell-reuse-marketplace/
├── frontend/           # Frontend application
├── backend/            # Backend API and database logic (see backend/README.md)
├── docs/               # Technical documentation
│   ├── architecture.md
│   ├── api-contracts.md
│   ├── database-schema.md
│   ├── development-workflow.md
│   └── backend-2-handoff.md
├── sample-data/        # Sample listings and donation resources
├── README.md
└── .gitignore
```

## 5. Getting Started

### Prerequisites

- **Backend:** Node.js 22.9 or newer, and npm.
- **Frontend:** to be documented once the frontend stack is chosen.

### Clone the Repository

```bash
git clone https://github.com/<owner>/cornell-reuse-marketplace.git
cd cornell-reuse-marketplace
```

Replace `<owner>` with the repository owner's GitHub username.

### Run Locally

**Frontend**

```bash
cd frontend
# Installation and startup commands TBD
```

**Backend**

```bash
cd backend
cp .env.example .env
npm install
npm run db:push    # create the SQLite database from the schema
npm run db:seed    # sample users and listings
npm run dev        # http://localhost:3000
```

Check it's running: `curl http://localhost:3000/api/health` returns `{"status":"ok"}`.

See [backend/README.md](backend/README.md) for all scripts, the folder structure, who owns which files, and backend conventions.

## 6. Team Organization

The project has six developers, divided into frontend and backend teams.

| Role | Responsibilities |
|---|---|
| Frontend Developer 1 | Marketplace browsing, search and filtering |
| Frontend Developer 2 | Listing creation and management interfaces |
| Frontend Developer 3 | Authentication, seller contact, donation resources UI |
| Backend Developer 1 | Database models, marketplace retrieval, search/filter logic |
| Backend Developer 2 | Listing creation and management services |
| Backend Developer 3 | Authentication and seller contact functionality |
| PM Leads | Coordinate requirements, assignments, milestones, and progress |

All members collaborate on integration, testing, and debugging.

## 7. Development Workflow

The team uses a simplified feature-branch workflow.

Each developer works independently on a feature branch and merges completed changes directly into `main`.

### Step 1: Create a Feature Branch

Before starting work, synchronize with `main`:

```bash
git switch main
git pull origin main
git switch -c feature/marketplace-browsing
```

Use descriptive branch names such as:

- `feature/marketplace-browsing`
- `feature/listing-creation`
- `feature/search-filtering`
- `feature/authentication`
- `feature/donation-resources`

### Step 2: Develop and Commit

Make changes within your assigned functionality.

```bash
git add .
git commit -m "feat: implement marketplace browsing"
git push -u origin feature/marketplace-browsing
```

Use clear commit messages describing the changes.

### Step 3: Merge into Main

Once the functionality is complete and tested:

```bash
git switch main
git pull origin main
git merge feature/marketplace-browsing
git push origin main
```

If merge conflicts occur, resolve them before committing or pushing the merge.

### Step 4: Clean Up

After merging successfully:

```bash
git branch -d feature/marketplace-browsing
git push origin --delete feature/marketplace-browsing
```

### Team Development Guidelines

- Do not develop directly on `main`.
- Create a separate feature branch for each major task.
- Pull the latest changes from `main` before starting new work.
- Test functionality before merging.
- Communicate with teammates before modifying shared files.
- Coordinate frontend/backend integration to ensure API compatibility.
- Avoid merging incomplete or broken functionality into `main`.
- Notify the team when major features are merged.

No pull requests, GitHub Issues, or GitHub Projects are required.

## 8. Project Coordination

PM leads will coordinate project progress using the team's agreed communication and task-tracking methods.

### Development Phases

1. **Technical Setup:** Finalize technology stack, repository setup, database design, and API contracts.
2. **Core Implementation:** Develop assigned frontend and backend components.
3. **Integration:** Connect frontend interfaces with backend services.
4. **Testing:** Verify functionality, resolve bugs, and validate workflows.
5. **Final Submission:** Prepare the functional MVP, documentation, and demonstration.

**Project Deadline:** Thanksgiving Break 2026.

## 9. Documentation

Technical specifications are maintained in the `docs/` directory.

| Document | Purpose |
|---|---|
| `architecture.md` | System architecture and technology choices |
| `api-contracts.md` | API endpoints and data exchange formats |
| `database-schema.md` | Database structure and relationships |
| `development-workflow.md` | Development procedures and team conventions |
| `backend-2-handoff.md` | What each teammate needs to know about the backend skeleton and listing endpoints |

## 10. Project Status

**Current Phase:** Core implementation.

- The backend skeleton (Express, Prisma, SQLite, tests) is on `main`.
- The listing create, update and delete API is on `main`. Its contract in `api-contracts.md` is still a draft awaiting team sign-off.
- The frontend stack and authentication approach are still to be decided.

---
