# ModelMeter

A 2026 portfolio demo for a problem large product companies are paying for right now: AI features that stay on a bigger model than the job needs.

ModelMeter lists sample workloads, scores each one for waste, and lets you move one workload to a smaller model. The page then shows the monthly dollar and energy change. This is sample data for a demo. It is not a bill, a contract, or a tool used by Microsoft, NVIDIA, Apple, Samsung, Google, or Starlink.

## What you can do

- See this month’s AI spend, estimated energy, and flagged waste
- Compare workloads such as support replies, code review, image generation, and search ranking
- Right-size one oversized workload and watch the month total drop
- Save that decision through a small Node.js API

## Run it

```bash
npm start
```

Open [http://localhost:4175](http://localhost:4175).

`GET /api/health` checks the server. `POST /api/decisions` stores a right-size decision in memory until the server stops. The page also keeps decisions in the browser.

## Stack

HTML, CSS, and JavaScript in the browser. Node.js `http` server with no dependencies. The waste score is a simple ranking: cost, calls, and whether a smaller model still fits the job. It does not call a remote AI model.
