import { Scheme } from '../types';

export const WHITELISTED_SCHEMES: Scheme[] = [
  {
    id: 'sbi-small-cap',
    name: 'SBI Small Cap Fund',
    description: 'An open-ended equity scheme investing in small cap stocks with long-term growth potential.',
    exitLoad: '1% if redeemed within 1 year; nil after 1 year.',
    minSIP: '₹500 per month',
    expenseRatio: '1.63% (Regular), 0.69% (Direct)',
    lockIn: 'Nil'
  },
  {
    id: 'sbi-nifty-next-50',
    name: 'SBI Nifty Next 50 Index Fund',
    description: 'An open-ended scheme replicating/tracking the Nifty Next 50 Index.',
    exitLoad: 'Nil (0%)',
    minSIP: '₹500 per month',
    expenseRatio: '0.32% (Regular), 0.15% (Direct)',
    lockIn: 'Nil'
  },
  {
    id: 'sbi-childrens-benefit',
    name: 'SBI Children\'s Benefit Fund Investment Plan',
    description: 'An open-ended fund for investment for children, having a lock-in period.',
    exitLoad: 'Nil (subject to lock-in requirements)',
    minSIP: '₹500 per month',
    expenseRatio: '1.81% (Regular), 0.85% (Direct)',
    lockIn: '5 years or till the child attains majority, whichever is earlier.'
  },
  {
    id: 'sbi-gold-fund',
    name: 'SBI Gold Fund',
    description: 'An open-ended fund of fund scheme investing in SBI Gold Exchange Traded Fund.',
    exitLoad: '1% if redeemed within 1 year; nil after 1 year.',
    minSIP: '₹500 per month',
    expenseRatio: '0.51% (Regular), 0.15% (Direct)',
    lockIn: 'Nil'
  }
];
