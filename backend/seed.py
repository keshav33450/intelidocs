from datetime import datetime, timedelta
import random

from firebase_config import db
from firebase_admin import auth as fb_auth


DEMO_USERS = [
    {
        "email": "admin@intellidocs.ai",
        "password": "Admin@123",
        "role": "admin",
        "name": "Alex Admin",
        "department": "IT",
    },
    {
        "email": "manager@intellidocs.ai",
        "password": "Manager@123",
        "role": "manager",
        "name": "Maya Manager",
        "department": "Engineering",
    },
    {
        "email": "staff@intellidocs.ai",
        "password": "Staff@123",
        "role": "staff",
        "name": "Sam Staff",
        "department": "HR",
    },
    {
        "email": "viewer@intellidocs.ai",
        "password": "Viewer@123",
        "role": "viewer",
        "name": "Vera Viewer",
        "department": "Operations",
    },
]

DOCS = [
    {
        "id": "doc1",
        "title": "Remote Work Policy 2025",
        "category": "HR",
        "department": "Human Resources",
        "visibility": "public",
        "tags": ["remote work", "hybrid", "WFH", "leave policy"],
        "summary_short": "Employees may work remotely up to 3 days per week with manager approval. International remote work allowed up to 60 days annually.",
        "summary_long": "This policy establishes guidelines for remote and hybrid work arrangements across the organization. Employees in eligible roles may work remotely up to three days per week, subject to manager approval and business needs. International remote work is permitted for up to 60 consecutive days per year with advance HR notification. All remote employees must maintain core working hours and attend required in-person meetings. Equipment and security standards apply equally to remote and in-office work environments.",
        "file_type": "pdf",
        "version_number": 1,
        "status": "processed",
        "chunk_count": 12,
        "file_url": "",
    },
    {
        "id": "doc2",
        "title": "AWS Integration Guide v2",
        "category": "Engineering",
        "department": "Engineering",
        "visibility": "public",
        "tags": ["AWS", "IAM", "S3", "API", "cloud", "Lambda"],
        "summary_short": "Comprehensive guide for integrating AWS services including IAM role setup, S3 bucket configuration, and Lambda deployment.",
        "summary_long": "This guide covers the complete process of integrating AWS services into the platform. Sections include IAM role creation with least-privilege principles, S3 bucket setup with versioning and encryption, Lambda function deployment using the Serverless Framework, API Gateway configuration with JWT authorizers, CloudWatch logging and alerting setup, and cost optimization strategies. The guide includes code samples, architecture diagrams, and troubleshooting steps for common integration issues.",
        "file_type": "pdf",
        "version_number": 2,
        "status": "processed",
        "chunk_count": 28,
        "file_url": "",
    },
    {
        "id": "doc3",
        "title": "GDPR Compliance Checklist",
        "category": "Legal",
        "department": "Legal",
        "visibility": "public",
        "tags": ["GDPR", "data privacy", "EU", "compliance", "retention"],
        "summary_short": "Covers GDPR Article requirements, data subject rights, retention schedules, and breach notification procedures.",
        "summary_long": "This checklist provides a comprehensive framework for GDPR compliance. It covers lawful basis for data processing under Articles 6 and 9, data subject rights including access, erasure, and portability, retention schedules by data category, data protection impact assessment requirements, breach notification timelines (72 hours to supervisory authority), processor agreement requirements, and cross-border transfer mechanisms including Standard Contractual Clauses. The document should be reviewed quarterly and updated when regulations change.",
        "file_type": "docx",
        "version_number": 3,
        "status": "processed",
        "chunk_count": 18,
        "file_url": "",
    },
    {
        "id": "doc4",
        "title": "Travel Reimbursement SOP",
        "category": "Operations",
        "department": "Operations",
        "visibility": "public",
        "tags": ["travel", "reimbursement", "expenses", "claims", "Uber"],
        "summary_short": "Employees may claim reimbursement for business travel including flights, local transport, and accommodation up to approved limits.",
        "summary_long": "This SOP outlines the process for claiming business travel reimbursements. Domestic flights must be booked via the corporate travel portal at least 5 days in advance. Hotel accommodation is reimbursable up to $200 per night in major cities and $150 elsewhere. Local transportation including taxis and rideshare services is reimbursable up to $50 per day with receipts. Meal allowances are $75 per day for domestic and $100 for international travel. All claims must be submitted within 30 days via the expense management system with receipts attached.",
        "file_type": "pdf",
        "version_number": 1,
        "status": "processed",
        "chunk_count": 10,
        "file_url": "",
    },
    {
        "id": "doc5",
        "title": "Payments API Reference v3",
        "category": "Engineering",
        "department": "Engineering",
        "visibility": "public",
        "tags": ["API", "payments", "OAuth2", "authentication", "REST", "webhook"],
        "summary_short": "Complete API reference for the Payments Service with OAuth2 auth, endpoint definitions, error codes, and webhooks.",
        "summary_long": "This reference document covers all aspects of the Payments Service API. Authentication uses OAuth2 client credentials flow with the X-Client-Id and X-Client-Secret headers. The base URL is https://payments.api.internal/v3. Key endpoints include POST /charges for creating charges, GET /charges/{id} for retrieval, POST /refunds, and GET /balance. Webhook events include payment.completed, payment.failed, and refund.processed. Rate limits are 1000 requests per minute. All amounts are in cents. Idempotency keys are required for charge creation.",
        "file_type": "pdf",
        "version_number": 3,
        "status": "processed",
        "chunk_count": 35,
        "file_url": "",
    },
    {
        "id": "doc6",
        "title": "Employee Code of Conduct",
        "category": "HR",
        "department": "Human Resources",
        "visibility": "public",
        "tags": ["conduct", "ethics", "policy", "compliance", "behavior"],
        "summary_short": "Sets expectations for professional behavior, workplace ethics, and disciplinary procedures for all employees.",
        "summary_long": "The Employee Code of Conduct establishes standards for professional behavior and ethical decision-making. All employees are expected to treat colleagues, clients, and partners with respect and professionalism. Conflicts of interest must be disclosed to management immediately. Company resources including equipment, software, and data must only be used for authorized business purposes. Violations may result in disciplinary action up to and including termination. Employees should report suspected violations to HR or through the anonymous ethics hotline. This policy applies to all full-time, part-time, and contract employees.",
        "file_type": "pdf",
        "version_number": 1,
        "status": "processed",
        "chunk_count": 14,
        "file_url": "",
    },
    {
        "id": "doc7",
        "title": "Q4 2024 Financial Report",
        "category": "Finance",
        "department": "Finance",
        "visibility": "restricted",
        "acl_roles": ["manager", "admin"],
        "tags": ["revenue", "Q4", "budget", "forecast", "earnings"],
        "summary_short": "Q4 revenue reached $4.2M exceeding targets by 12%. Operating costs reduced 8% through process optimization.",
        "summary_long": "Q4 2024 financial results demonstrate strong performance across all business units. Total revenue of $4.2M exceeded the quarterly target of $3.75M by 12%. Gross margin improved to 68% from 64% in Q3 due to improved pricing and reduced COGS. Operating expenses of $1.8M were 8% below budget through headcount optimization and vendor renegotiations. EBITDA for the quarter was $1.04M representing a 24.8% margin. Customer acquisition cost decreased 15% to $420. Annual recurring revenue grew 34% year-over-year to $16.8M. Full year 2025 guidance is set at $20-22M revenue.",
        "file_type": "pdf",
        "version_number": 1,
        "status": "processed",
        "chunk_count": 22,
        "file_url": "",
    },
    {
        "id": "doc8",
        "title": "Board Meeting Minutes Jan 2025",
        "category": "Management",
        "department": "Executive",
        "visibility": "restricted",
        "acl_roles": ["admin"],
        "tags": ["board", "meeting", "strategy", "Q1", "decisions"],
        "summary_short": "January board meeting covering 2025 strategic priorities, budget approvals, and executive KPI targets.",
        "summary_long": "The January 2025 board meeting addressed key strategic priorities for the fiscal year. The board approved a total operating budget of $12M with allocations across Engineering (35%), Sales & Marketing (28%), Operations (22%), and G&A (15%). Three strategic initiatives were approved: AI platform expansion, European market entry, and enterprise customer program. Executive KPIs were established including ARR growth target of 35%, NPS above 50, and employee retention above 90%. The board approved two senior hires in VP Engineering and VP Sales roles. Next board meeting scheduled for April 2025.",
        "file_type": "docx",
        "version_number": 1,
        "status": "processed",
        "chunk_count": 16,
        "file_url": "",
    },
]

QUERIES = [
    "remote work policy",
    "travel reimbursement",
    "AWS IAM setup",
    "GDPR compliance",
    "API authentication",
    "leave policy",
    "code of conduct",
    "Q4 financial report",
    "bonus policy",
    "onboarding checklist",
    "data retention",
    "Lambda deployment",
    "expense claims",
    "breach notification",
    "OAuth2 token",
]


def seed():
    print("🌱 Seeding IntelliDocs...")

    # Users
    for user in DEMO_USERS:
        try:
            fb_user = fb_auth.create_user(
                email=user["email"],
                password=user["password"],
                display_name=user["name"],
            )
            uid = fb_user.uid
        except Exception:
            try:
                fb_user = fb_auth.get_user_by_email(user["email"])
                uid = fb_user.uid
            except Exception:
                print(f"Skipping user {user['email']}")
                continue

        db.collection("users").document(uid).set(
            {
                "email": user["email"],
                "role": user["role"],
                "name": user["name"],
                "department": user["department"],
                "created_at": datetime.now(),
                "last_active": datetime.now(),
            }
        )
        print(f"✅ User: {user['email']} ({user['role']})")

    # Documents
    for doc in DOCS:
        doc_id = doc.pop("id")
        doc["owner_uid"] = "seed"
        doc["created_at"] = datetime.now() - timedelta(days=random.randint(1, 30))
        db.collection("documents").document(doc_id).set(doc)
        print(f"✅ Document: {doc['title']}")

    # Search events
    modes = ["keyword", "semantic", "hybrid"]
    for _ in range(20):
        db.collection("search_events").add(
            {
                "user_id": "seed_user",
                "query": random.choice(QUERIES),
                "mode": random.choice(modes),
                "result_count": random.randint(0, 8),
                "latency_ms": random.randint(80, 400),
                "filters": {},
                "timestamp": datetime.now()
                - timedelta(days=random.randint(0, 7), hours=random.randint(0, 23)),
            }
        )
    print("✅ Seeded 20 search events")
    print("🎉 Seeding complete!")


if __name__ == "__main__":
    seed()

