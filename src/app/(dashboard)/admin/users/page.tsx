"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useAdminUsers, useChangeUserRole, type AdminUserListItem } from "@/hooks/use-api";
import { toBackendRole } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, ChevronLeft, ChevronRight } from "lucide-react";
import type { UserRole } from "@/config/dashboard-nav";

const ROLES: UserRole[] = ["Artist", "Individual/Business", "Charity/Social Enterprise", "Admin"];

const ROLE_BADGE_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  Artist: "secondary",
  "Individual/Business": "default",
  "Charity/Social Enterprise": "outline",
  Admin: "destructive",
};

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [dialogUser, setDialogUser] = useState<AdminUserListItem | null>(null);
  const [newRole, setNewRole] = useState<string>("");

  const backendRoleFilter = roleFilter && roleFilter !== "ALL" ? toBackendRole(roleFilter as UserRole) : undefined;
  const { data, isLoading } = useAdminUsers(page, 20, search || undefined, backendRoleFilter);
  const changeRole = useChangeUserRole();

  if (user?.role !== "Admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <h2 className="text-xl font-semibold">Access Denied</h2>
      </div>
    );
  }

  const handleChangeRole = async () => {
    if (!dialogUser || !newRole) return;
    try {
      await changeRole.mutateAsync({ userId: dialogUser.id, role: toBackendRole(newRole as UserRole) });
      toast({ title: "Role Updated", description: `${dialogUser.name}'s role changed to ${newRole}.` });
      setDialogUser(null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to change role";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">User Management</h1>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                className="pl-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v); setPage(0); }}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Roles</SelectItem>
                {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Onboarded</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.content.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Badge variant={ROLE_BADGE_VARIANT[u.role] ?? "secondary"}>{u.role}</Badge>
                      </TableCell>
                      <TableCell>{u.onboardingComplete ? "Yes" : "No"}</TableCell>
                      <TableCell>{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { setDialogUser(u); setNewRole(u.role); }}
                          disabled={u.id === user?.id}
                        >
                          Change Role
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {data?.content.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No users found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Showing {data.number * 20 + 1}–{Math.min((data.number + 1) * 20, data.totalElements)} of {data.totalElements}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= data.totalPages - 1}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!dialogUser} onOpenChange={(open) => !open && setDialogUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Role</DialogTitle>
            <DialogDescription>
              Change the role for <strong>{dialogUser?.name}</strong> ({dialogUser?.email}).
            </DialogDescription>
          </DialogHeader>
          <Select value={newRole} onValueChange={setNewRole}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogUser(null)}>Cancel</Button>
            <Button onClick={handleChangeRole} disabled={changeRole.isPending || newRole === dialogUser?.role}>
              {changeRole.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
