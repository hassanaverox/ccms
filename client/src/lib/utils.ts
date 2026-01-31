/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Utility Functions
 * 
 * Common helper functions for:
 * - Tailwind CSS class merging
 * - PKR currency formatting
 * - Date formatting (Pakistani format DD/MM/YYYY)
 * - Status and priority helpers
 * 
 * @module lib/utils
 * @author Averox Ltd Development Team
 */

import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPKR(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined) return "PKR 0";
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return `PKR ${num.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getRelativeTime(date: Date | string): string {
  const now = new Date();
  const target = typeof date === "string" ? new Date(date) : date;
  const diffMs = target.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 0 && diffDays <= 7) return `In ${diffDays} days`;
  if (diffDays < 0 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`;
  return formatDate(target);
}

export function getDaysUntil(date: Date | string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = typeof date === "string" ? new Date(date) : date;
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function getCourtTierLabel(tier: string): string {
  const labels: Record<string, string> = {
    banking_court: "Banking Court",
    high_court: "High Court",
    supreme_court: "Supreme Court",
    civil_court: "Civil Court",
  };
  return labels[tier] || tier;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    filed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    in_progress: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    adjourned: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    reserved: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    decided: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    appeal: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    closed: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
  };
  return colors[status] || colors.filed;
}

export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    high: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    low: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  };
  return colors[priority] || colors.medium;
}

export function getLitigationStatusColor(status: string): string {
  const colors: Record<string, string> = {
    active: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    settled: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    dismissed: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
    withdrawn: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    decreed: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  };
  return colors[status] || colors.active;
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}
