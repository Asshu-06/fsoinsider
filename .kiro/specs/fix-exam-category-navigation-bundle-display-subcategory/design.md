# Design Document: Fix Examination Category Navigation, Bundle Display, and Bulk Upload Subcategory

## Overview

This feature addresses three distinct but related issues in the examination system: (1) dynamic category/subcategory menu navigation in the user-facing Header component, (2) displaying bundle associations in the admin examinations list, and (3) adding subcategory selection to the bulk upload flow. The solution involves modifying React components to fetch and display dynamic category/subcategory data, adding bundle relationship queries to admin views, and extending the bulk upload form with cascading subcategory dropdowns.

## Architecture

```mermaid
graph TD
    A[User Header Component] -->|Fetches| B[exam_categories Table]
    A -->|Fetches| C[exam_subcategories Table]
    D[Admin Examinations List] -->|Fetches with JOIN| E[examinations Table]
    E -->|Joins| F[bundle_exams Table]
    F -->|References| G[exam_bundles Table]
    H[BulkUploadExams Component] -->|Fetches| B
    H -->|Fetches filtered| C
    H -->|Submits with| I[subcategory_id field]
```

## Main Algorithm/Workflow

```mermaid
sequenceDiagram
    participant User
    participant Header
    participant SupabaseDB
    participant AdminExams
    participant BulkUpload

    User->>Header: Hovers over "Examinations"
    Header->>SupabaseDB: Fetch categories & subcategories
    SupabaseDB-->>Header: Return categories with nested subcategories
    Header->>User: Display dynamic category menu

    User->>AdminExams: Views examination list
    AdminExams->>SupabaseDB: Fetch exams with bundle JOIN
    SupabaseDB-->>AdminExams: Return exams with bundle names
    AdminExams->>User: Display table with bundle column

    User->>BulkUpload: Selects category dropdown
    BulkUpload->>SupabaseDB: Fetch subcategories for category
    SupabaseDB-->>BulkUpload: Return filtered subcategories
    BulkUpload->>User: Show subcategory dropdown
    User->>BulkUpload: Selects subcategory
    BulkUpload->>SupabaseDB: Submit exam with subcategory_id
