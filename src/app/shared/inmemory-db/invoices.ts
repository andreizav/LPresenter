import { Invoice } from "../models/invoice.model";

export class InvoiceDB {
  static invoices: Invoice[] = [
      {
          id: '5a9ae2106518248b68251fd1',
          orderNo: 'INV-2026-001',
          status: 'pending',
          date: (new Date()),
          currency: '$',
          vat: 10,
          buyer: {
              name: 'Schoen, Conn & Mills Corp',
              address: 'finance@senger.com \n 61 Johnson St. Shirley, NY 11967 \n \n +1 (202) 555-0170',
          },
          seller: {
              name: 'Ltemplate Systems Inc.',
              address: 'billing@ltemplate.dev \n 100 Montgomery St, Suite 1800. San Francisco, CA 94104 \n \n +1 (415) 555-0199',
          },
          item: [{
              name: 'Enterprise Cloud Platform License',
              unit: 1,
              price: 1800
          }, {
              name: 'Dedicated Kubernetes Cluster Support',
              unit: 12,
              price: 250
          }]
      },
      {
          id: '5a9ae2106518248b68251fd2',
          orderNo: 'INV-2026-002',
          status: 'processing',
          date: (new Date()),
          currency: '$',
          vat: 10,
          buyer: {
              name: 'New Age Technologies Inc.',
              address: 'accounts@newage-tech.io \n 7664 Rockcrest Road. Longview, TX 75604 \n \n +1 (202) 555-0153',
          },
          seller: {
              name: 'Ltemplate Systems Inc.',
              address: 'billing@ltemplate.dev \n 100 Montgomery St, Suite 1800. San Francisco, CA 94104 \n \n +1 (415) 555-0199',
          },
          item: [{
              name: 'Full-Stack Architecture Consulting',
              unit: 40,
              price: 150
          }, {
              name: 'High-Availability Database Tuning',
              unit: 1,
              price: 2500
          }]
      },
      {
          id: '5a9ae2106518248b68251fd3',
          orderNo: 'INV-2026-003',
          status: 'delivered',
          date: (new Date()),
          currency: '$',
          vat: 10,
          buyer: {
              name: 'Predovic, Schowalter & Haag Ltd',
              address: 'billing@price-consulting.com \n 7178 Plumb Branch Dr. South Bend, IN 46614 \n \n +1 (574) 555-0182',
          },
          seller: {
              name: 'Ltemplate Systems Inc.',
              address: 'billing@ltemplate.dev \n 100 Montgomery St, Suite 1800. San Francisco, CA 94104 \n \n +1 (415) 555-0199',
          },
          item: [{
              name: 'Security Audit & Compliance Review',
              unit: 1,
              price: 5000
          }, {
              name: 'Automated CI/CD Pipeline Integration',
              unit: 1,
              price: 3500
          }]
      },
      {
          id: '5a9ae2106518248b68251fd4',
          orderNo: 'INV-2026-004',
          status: 'delivered',
          date: (new Date()),
          currency: '$',
          vat: 10,
          buyer: {
              name: 'Hane Global PLC',
              address: 'procurement@hane-global.org \n 858 8th St. Nanuet, NY 10954 \n \n +1 (202) 555-0131',
          },
          seller: {
              name: 'Ltemplate Systems Inc.',
              address: 'billing@ltemplate.dev \n 100 Montgomery St, Suite 1800. San Francisco, CA 94104 \n \n +1 (415) 555-0199',
          },
          item: [{
              name: 'SaaS Platform Annual Subscription (500 Seats)',
              unit: 1,
              price: 12000
          }, {
              name: 'Priority 24/7 SLA Incident Response',
              unit: 12,
              price: 500
          }]
      }
  ]
}