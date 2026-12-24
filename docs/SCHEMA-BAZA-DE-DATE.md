# Schema bazei de date

```mermaid
erDiagram
    categories ||--o{ subcategories : ""
    subcategories ||--o{ products : ""
    users ||--o{ orders : ""
    users ||--o{ sessions : ""
    orders ||--|{ order_lines : ""
    products |o..o{ order_lines : ""

    categories {
        TEXT id PK
        TEXT slug UK
        TEXT name
        TEXT line
    }
    subcategories {
        TEXT id PK
        TEXT slug UK
        TEXT name
        TEXT category_id FK
    }
    products {
        TEXT id PK
        TEXT slug UK
        TEXT name
        TEXT brand
        TEXT description
        TEXT specs
        INTEGER daily_rate
        INTEGER replacement_value
        INTEGER capacity
        TEXT subcategory_id FK
        TEXT shape
        TEXT colors
        TEXT created_at
    }
    users {
        TEXT id PK
        TEXT email UK
        TEXT first_name
        TEXT last_name
        TEXT phone
        TEXT role
        TEXT created_at
        TEXT password_hash
    }
    sessions {
        TEXT token_hash PK
        TEXT user_id FK
        TEXT expires_at
    }
    orders {
        TEXT id PK
        TEXT reference UK
        TEXT user_id FK
        TEXT start_date
        TEXT end_date
        INTEGER days
        INTEGER total
        TEXT status
        TEXT created_at
    }
    order_lines {
        TEXT order_id PK, FK
        INTEGER position PK
        TEXT product_id
        TEXT product_name
        TEXT shape
        TEXT colors
        INTEGER daily_rate
        INTEGER quantity
    }
```
