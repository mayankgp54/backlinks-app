"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";

const colors = ["#4F46E5", "#0D9488", "#D97706", "#16A34A", "#DC2626", "#64748B"];

export function DashboardCharts({
  requestStatus,
  websiteStatus,
  linkHealth,
}: {
  requestStatus: Array<{ name: string; value: number }>;
  websiteStatus: Array<{ name: string; value: number }>;
  linkHealth: Array<{ name: string; value: number }>;
}) {
  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-3">
      <Card>
        <h2 className="mb-4 text-sm font-semibold">Requests by status</h2>
        {requestStatus.every((item) => item.value === 0) ? (
          <p className="text-sm text-muted-foreground">No requests to chart yet.</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={requestStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
      <Card>
        <h2 className="mb-4 text-sm font-semibold">Website status</h2>
        {websiteStatus.every((item) => item.value === 0) ? (
          <p className="text-sm text-muted-foreground">No websites to chart yet.</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={websiteStatus} dataKey="value" nameKey="name" outerRadius={80}>
                  {websiteStatus.map((item, index) => (
                    <Cell key={item.name} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
      <Card>
        <h2 className="mb-4 text-sm font-semibold">Link health</h2>
        {linkHealth.every((item) => item.value === 0) ? (
          <p className="text-sm text-muted-foreground">No published links to chart yet.</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={linkHealth}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#0D9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
