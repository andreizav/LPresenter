export class InboxDB {
  public messages = [
    {
      sender: {
        name: 'Elena Rostova',
        photo: 'assets/images/face-1.jpg'
      },
      date: new Date('2026-09-12T14:30:00'),
      selected: false,
      subject: 'Welcome to the Ltemplate Enterprise Platform',
      message: `<p>Hi Watson,</p>
            <p>Welcome to your newly provisioned enterprise workspace! Your organization cluster and initial administrative credentials have been successfully activated.</p>
            <p>Here are three quick recommendations to get your team onboarded smoothly:</p>
            <ul>
              <li><strong>Configure Single Sign-On (SSO):</strong> Navigate to Organization Settings to connect your Okta or Google Workspace IdP.</li>
              <li><strong>Review Role-Based Access:</strong> Assign custom roles and scope API tokens per environment.</li>
              <li><strong>Set Up Webhooks:</strong> Configure event dispatch endpoints for real-time order and audit notifications.</li>
            </ul>
            <p>If you have any questions or need architecture assistance, feel free to reply directly to this thread.</p><br>
            Best regards,<br>
            Elena Rostova<br>
            Head of Solutions Architecture`
    },
    {
      sender: {
        name: 'Security Operations',
        photo: 'assets/images/face-2.jpg'
      },
      date: new Date('2026-09-11T09:15:00'),
      selected: false,
      subject: 'Security Advisory: Scheduled TLS Certificate Rotation',
      message: `<p>Hello Team,</p>
            <p>This is an automated notification regarding the scheduled rotation of ingress SSL/TLS certificates across our production clusters.</p>
            <blockquote>
            Maintenance Window: Saturday, September 19, 2026 — 02:00 to 02:30 UTC.<br>
            Expected Impact: Zero downtime. Active sessions and WebSocket streams will maintain transparent connection failover.
            </blockquote>
            <p>All automated verification checks and staging canary deployments have passed with 100% compliance. No manual action is required on your end.</p><br>
            Regards,<br>
            SecOps Team`
    },
    {
      sender: {
        name: 'Marcus Vance',
        photo: 'assets/images/face-3.jpg'
      },
      date: new Date('2026-09-09T16:45:00'),
      selected: false,
      subject: 'Q3 Cloud Infrastructure & Latency Benchmark Report',
      message: `<p>Hi Watson,</p>
            <p>Attached is our comprehensive Q3 infrastructure review. Over the past quarter, average API response times decreased from 145ms to 84ms following our PostgreSQL connection pool optimization and Redis multi-region caching rollout.</p>
            <p>Key highlights from the report:</p>
            <ul>
              <li>99.992% uptime achieved across all three production availability zones.</li>
              <li>Peak throughput reached 42,000 requests/sec with zero packet loss.</li>
              <li>Infrastructure cost per 1M transactions reduced by 18.5%.</li>
            </ul>
            <p>Let me know if you would like to review the Grafana telemetry dashboards together during our Thursday sync.</p><br>
            Cheers,<br>
            Marcus`
    },
    {
      sender: {
        name: 'Billing & Invoicing',
        photo: 'assets/images/face-4.jpg'
      },
      date: new Date('2026-09-07T11:00:00'),
      selected: false,
      subject: 'Invoice INV-2026-004 Confirmation & Receipt',
      message: `<p>Dear Watson,</p>
            <p>Thank you for your business. Your recent payment for <strong>Enterprise SaaS Platform Annual Subscription</strong> has been processed successfully.</p>
            <p><strong>Invoice Number:</strong> INV-2026-004<br>
            <strong>Billing Period:</strong> September 2026 – September 2027<br>
            <strong>Amount Paid:</strong> $12,500.00 USD (Includes 10% VAT)</p>
            <p>You can download the full PDF receipt and view past invoice history directly from your Billing Portal.</p><br>
            Kind regards,<br>
            Ltemplate Finance Team`
    },
    {
      sender: {
        name: 'Michael Chang',
        photo: 'assets/images/face-5.jpg'
      },
      date: new Date('2026-09-05T13:20:00'),
      selected: false,
      subject: 'Pull Request Approved: Angular 20 Signals & Zoneless Migration',
      message: `<p>Watson,</p>
            <p>I completed the code review for PR #142 (Migration of core dashboard widgets to signal-based inputs and zoneless change detection).</p>
            <p>Bundle size decreased by 14% and initial contentful paint improved by 120ms in our Lighthouse benchmarks. I have approved and merged the branch into <code>main</code>.</p>
            <p>Automated staging smoke tests are green. Ready for production rollout whenever you give the green light.</p><br>
            Thanks,<br>
            Michael`
    },
    {
      sender: {
        name: 'Sarah Connor',
        photo: 'assets/images/face-6.jpg'
      },
      date: new Date('2026-09-03T10:10:00'),
      selected: false,
      subject: 'Webhook Delivery Retries: Operational Best Practices',
      message: `<p>Hello Platform Engineering,</p>
            <p>Following customer inquiries regarding webhook reliability during third-party gateway downtime, we have implemented an exponential backoff policy with automatic jitter.</p>
            <blockquote>
            Failed dispatches are now retried at 5s, 30s, 5m, 30m, and 2h intervals before routing to the Dead Letter Queue (DLQ).
            </blockquote>
            <p>Documentation and testing sandbox scripts have been published to the Developer Portal.</p><br>
            Best,<br>
            Sarah`
    },
    {
      sender: {
        name: 'David Kim',
        photo: 'assets/images/face-2.jpg'
      },
      date: new Date('2026-08-30T15:00:00'),
      selected: false,
      subject: 'API v3 Deprecation Timeline & SDK Migration Guide',
      message: `<p>Hi Watson,</p>
            <p>Please note that legacy API v2 endpoints will sunset on December 31, 2026. All partner integrations must migrate to API v3 which provides OpenAPI 3.1 specifications, gRPC streaming, and field masking.</p>
            <p>The TypeScript SDK v3.4.0 is now published to npm and includes drop-in backward compatibility wrappers.</p><br>
            Regards,<br>
            David Kim<br>
            Developer Relations`
    },
    {
      sender: {
        name: 'Maya Jenkins',
        photo: 'assets/images/face-4.jpg'
      },
      date: new Date('2026-08-25T08:30:00'),
      selected: false,
      subject: 'Customer Feedback Summary: August Enterprise Cohort',
      message: `<p>Hi Team,</p>
            <p>We received overwhelmingly positive feedback from our August enterprise beta cohort. Customers particularly highlighted the speed of the cryptocurrency real-time tracker and the intuitive invoice generator.</p>
            <p>Overall Customer Satisfaction (CSAT) score reached 4.9/5.0 with a Net Promoter Score (NPS) of +68.</p><br>
            Keep up the great work!<br>
            Maya`
    }
  ]
}