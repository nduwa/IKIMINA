# IKIMINA PACE System

A centralized digital platform designed to support, standardize, and oversee the management of multiple IKIMINA groups under the PACE institution.

## Features

### PACE Management
- Platform governance and oversight
- IKIMINA lifecycle management
- User access and security management  
- Monitoring and read-only dashboards
- Aggregated reporting

### IKIMINA Operations
- Member and share management
- Contribution tracking per cycle
- Payout/rotation management
- Loan management and approval
- Double purchase (early payout)
- Penalty management
- Reporting and statements
- Notifications and communication

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: NextAuth.js
- **Styling**: Tailwind CSS
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database running
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ikimina-pace-web
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Update the `.env` file with your database credentials:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/ikimina_pace_db"
   NEXTAUTH_SECRET="your-secret-key-here-change-in-production"
   NEXTAUTH_URL="http://localhost:3000"
   ```

4. **Set up the database**
   
   Create the database:
   ```bash
   # Using psql
   createdb ikimina_pace_db
   
   # Or in PostgreSQL shell
   CREATE DATABASE ikimina_pace_db;
   ```

5. **Push database schema**
   ```bash
   npm run db:push
   ```

6. **Seed the database** (optional, for demo data)
   ```bash
   npm run db:seed
   ```

7. **Run the development server**
   ```bash
   npm run dev
   ```

8. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## Demo Credentials

After seeding the database, you can login with:

### PACE Super Admin
- **Email**: pacerwanda@gmail.com
- **Password**: Pa$$word

### IKIMINA Admin (Demo)
- **Email**: admin@ikimina-demo.rw
- **Password**: Pa$$word

> **Note**: On first run, if no PACE admin exists, a default super admin account will be automatically created with the credentials above.

## Project Structure

```
ikimina-pace-web/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Database seeding script
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── auth/          # NextAuth API routes
│   │   ├── ikimina/           # IKIMINA dashboard pages
│   │   ├── pace/              # PACE dashboard pages
│   │   ├── login/             # Login page
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page with redirect logic
│   ├── components/
│   │   ├── DashboardLayout.tsx    # Shared dashboard layout
│   │   └── AuthProvider.tsx      # NextAuth session provider
│   └── lib/
│       ├── auth.ts            # NextAuth configuration
│       ├── prisma.ts          # Prisma client instance
│       └── utils.ts           # Utility functions
├── .env                       # Environment variables
├── package.json
└── README.md
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run linter
- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema to database
- `npm run db:seed` - Seed database with demo data

## License

Proprietary - IKIMINA PACE System

# IKIMINA
IKIMINA – Sisitemu yo Gucunga Amatsinda y’Ikimina
# Inyandiko y’Ibisabwa by’Igicuruzwa (PRD)

## Izina ry’Umushinga

**IKIMINA – Sisitemu yo Gucunga Amatsinda y’Ikimina**

## Verisiyo

v1.0
---

## 1. Incamake rusange (Overview)

IKIMINA System ni sisitemu imwe ikomatanya ibikorwa byose by’Ikimina ku rubuga rumwe, ikora kuri **Web na Telephone**. Sisitemu icunga:

* Kwiyandikisha kw’abanyamuryango
* Gutanga umusanzu, kugaragaza ibirarane
* Guhemba abanyamuryango mu byiciro (rotation)
* Kugurizanya amafaranga no kwishyura amadeni
* Kugura double (guhembwa mbere y’igihe)
* Kubara ibihano by’ubukererwe cyangwa ibirarane mu misanzu
* Gushyigikira imigabane myinshi ku munyamuryango umwe
* Gucunga raporo z’imari zose z’Ikimina

Iyi sisitemu ihuza ibikorwa byose mu mucyo, ikagabanya amakosa, ikanorohereza imicungire y’imari n’amafaranga y’Ikimina.

---

## 2. Inkomoko y’Ikibazo (Background & Problem Statement)

Mu mikorere isanzwe y’Ikimina:

* Kwiyandikisha, imisanzu, inguzanyo n’amaraporo bikorwa mu buryo bwa kera (mu makayi cyangwa kubara intoki)
* Kubura amakuru y’amateka y’imisanzu, inguzanyo, ibihano, no kugurizanya double
* Kudashobora gukurikirana imigabane y’umunyamuryango umwe

Ibi bitera amakosa, amakimbirane, no kutizerana hagati y’abanyamuryango. Hakenewe sisitemu imwe ihuriweho ihuza **abanyamuryango → imisanzu → guhemba → inguzanyo → double → ibihano → raporo**.

---

## 3. Intego n’Ibyitezwe (Goals & Objectives)

* Kunoza imicungire y’Ikimina hifashishijwe ikoranabuhanga
* Kubika amakuru y’abanyamuryango mu buryo bwizewe
* Gukurikirana imisanzu, guhemba, inguzanyo, double n’ibihano neza
* Kugabanya amakosa mu ibaruramari
* Kongera umucyo n’icyizere mu banyamuryango
* Gukora sisitemu ikoreshwa kuri Web na Telephone

---

## 4. Ibipimo by’Intsinzi (Success Metrics – KPIs)

* 100% by’imisanzu yandikwa muri sisitemu
* 0% kubura amakuru y’inguzanyo, double cyangwa ibihano
* Kugabanuka kw’amakimbirane ajyanye n’imari
* Raporo zikorwa mu buryo bwikora (automated)

---

## 5. Abakoresha Sisitemu (Target Users)

| Uruhare             | Ibisobanuro                                               |
| ------------------- | --------------------------------------------------------- |
| Umuyobozi w’Ikimina | Afata ibyemezo, asuzuma raporo                            |
| Umunyamabanga       | Yandika abanyamuryango n’ibikorwa                         |
| Umubitsi            | Akurikirana imisanzu, guhemba, inguzanyo, double, ibihano |
| Umunyamuryango      | Areba umusanzu n’inguzanyo bye                            |

---

## 6. Inkuru z’Abakoresha (User Stories)

* Nk’umubitsi, nshaka kwandika imisanzu, guhemba no kubara inguzanyo kugira ngo mbone imibare nyayo.
* Nk’umuyobozi, nshaka kubona raporo rusange y’imari y’Ikimina.
* Nk’umunyamuryango, nshaka kureba umusanzu, inguzanyo, na double yanjye.

---

## 7. Ibisabwa by’Imikorere (Functional Requirements)

### 7.1 Gucunga Abanyamuryango

* Kwiyandikisha kw’abanyamuryango
* Kubika amazina, nimero ya telefone, itariki yo kwinjira
* Gushyira abanyamuryango mu matsinda cyangwa ibyiciro

### 7.2 Gutanga Umusanzu

* Kwandika imisanzu ya buri munyamuryango
* Gushyigikira imisanzu ya buri cyumweru cyangwa ukwezi
* Kwerekana umusanzu wose watanzwe n’usigaye
* Kubara ibirarane

### 7.3 Guhemba (Rotation)

* Gushyiraho gahunda yo guhemba hakurikijwe imigabane n’urutonde rwemejwe
* Kugenzura ko nta birarane byasigaye ku uhembwa
* Kwemeza ko umunyamuryango atarahembwe inshuro irenze imwe

### 7.4 Kugurizanya (Inguzanyo) & Kwishyura

* Kwemerera abanyamuryango gusaba inguzanyo
* Kwandika ingano y’inguzanyo, inyungu, igihe cyo kwishyura
* Kwakira ubwishyu bw’inguzanyo (bwose cyangwa igice)
* Kwerekana amadeni asigaye

### 7.5 Kugura Double

* Kwemerera umunyamuryango gusaba guhembwa mbere y’igihe
* Gushyira inyongera (service fee / interest)
* Kuvugurura gahunda yo guhemba mu buryo bwikora

### 7.6 Ibihano

* Kubara ihazabu ku batinze kwishyura inguzanyo cyangwa double
* Gushyiraho ibihano ku batatanze umusanzu ku gihe
* Guhagarika by’igihe gito ku guhembwa cyangwa kugurizwa

### 7.7 Imigabane Myinshi ku Munyamuryango

* Kwemerera umunyamuryango kugira imigabane irenze imwe
* Ibarwa ry’umusanzu, guhemba, n’inguzanyo bishingiye ku mubare w’imigabane

---

## 8. Ibisabwa bitari Imikorere (Non‑Functional Requirements)

* Umutekano: Roles n’inshingano
* Imikorere: Paji zikorera munsi y’amasegonda 3
* Kuboneka: 99% by’igihe
* Kubika amakuru: Backup ya buri munsi

---

## 9. Ibisabwa bya UI / UX

* Interface yoroshye kandi yumvikana
* Dashboard igaragaza abanyamuryango, imisanzu, inguzanyo, double, ibihano
* Ifishi zoroshye zo kwinjiza amakuru

---

## 10. Ibyemezo n’Imipaka (Assumptions & Constraints)

* Abanyamuryango bafite telefone cyangwa mudasobwa
* Internet iraboneka
* Sisitemu ni web‑based (Phase 1)

---

## 11. Igihe cyo Gushyira mu Bikorwa (Timeline)

* Gusobanura ibisabwa: Icyumweru cya 1
* Iterambere rya sisitemu: Ibyumweru 2–5
* Igerageza n’amahugurwa: Icyumweru cya 6
* Gutangira gukoresha sisitemu: Icyumweru cya 7

---

## 12. Ibikorwa By’Ingenzi (Key Features)

* Kwiyandikisha kw’abanyamuryango no kubika amakuru yabo
* Gutanga imisanzu no kubara ibirarane
* Guhemba abanyamuryango hakurikijwe rotation
* Kugurizanya no kwishyura inguzanyo
* Kugura double hakurikijwe amategeko
* Kubara ibihano by’ubukererwe n’ibirarane
* Gushyigikira imigabane myinshi ku munyamuryango umwe
* Gucunga raporo zose mu buryo bwikora
* Ikoreshwa kuri Web na Telephone (Android / iOS)

---

## 13. Ibyitezwe (Expected Impact)

* Gucunga IKIMINA mu mucyo, mu kuri, no mu mutekano
* Kugabanya amakosa, uburiganya, n’ubwambuzi
* Kwihutisha imikorere n’ifatwa ry’imyanzuro
* Kongera icyizere n’imikoranire myiza hagati y’abanyamuryango
