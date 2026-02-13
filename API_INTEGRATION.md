# API Integration Guide

This document outlines the backend API requirements for the Iwalesin Admin Web Portal.

## Base URL

```
http://localhost:3001/api
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <token>
```

## API Endpoints

### 1. Authentication

#### Login
```http
POST /admin/login
Content-Type: application/json

{
  "email": "admin@iwalesin.com",
  "password": "password123"
}

Response:
{
  "token": "jwt_token_here",
  