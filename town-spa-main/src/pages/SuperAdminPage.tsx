import { useState, useMemo } from "react";
import { Navigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft, LogOut, Plus, MapPin, Users, Settings, Trash2, Edit, UserPlus, Building2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useIsAdmin, useAuth } from "@/hooks/useAuth";
import { useTherapists, Therapist } from "@/hooks/useBookingData";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Location {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

interface AdminProfile {
  id: string;
  user_id: string;
  display_name: string;
  email: string;
  created_at: string;
}

function useLocations() {
  return useQuery({
    queryKey: ["locations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("locations").select("*").order("created_at");
      if (error) throw error;
      return data as Location[];
    },
  });
}

function useAdminLocations() {
  return useQuery({
    queryKey: ["admin_locations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("admin_locations").select("*");
      if (error) throw error;
      return data as { id: string; user_id: string; location_id: string }[];
    },
  });
}

function useAdminProfiles() {
  return useQuery({
    queryKey: ["admin_profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("admin_profiles").select("*").order("created_at");
      if (error) throw error;
      return data as AdminProfile[];
    },
  });
}

const SuperAdminPage = () => {
  const { isAdmin, isSuperAdmin, loading, user } = useIsAdmin();
  const { signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: locations } = useLocations();
  const { data: therapists } = useTherapists();
  const { data: adminLocations } = useAdminLocations();
  const { data: adminProfiles } = useAdminProfiles();

  // Location form state
  const [locName, setLocName] = useState("");
  const [locAddress, setLocAddress] = useState("");
  const [locPhone, setLocPhone] = useState("");
  const [locEmail, setLocEmail] = useState("");
  const [locDialogOpen, setLocDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);

  // Therapist form state
  const [therapistName, setTherapistName] = useState("");
  const [therapistBio, setTherapistBio] = useState("");
  const [therapistSpecialties, setTherapistSpecialties] = useState("");
  const [therapistLocationId, setTherapistLocationId] = useState("unassigned");
  const [therapistDialogOpen, setTherapistDialogOpen] = useState(false);

  // Admin form state
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminDisplayName, setAdminDisplayName] = useState("");
  const [adminLocationId, setAdminLocationId] = useState("");
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);

  // Assign location dialog
  const [assignAdminUserId, setAssignAdminUserId] = useState("");
  const [assignLocationId, setAssignLocationId] = useState("");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);

  const therapistsByLocation = useMemo(() => {
    const map: Record<string, Therapist[]> = {};
    therapists?.forEach((t: Therapist) => {
      const lid = t.location_id || "unassigned";
      if (!map[lid]) map[lid] = [];
      map[lid]!.push(t);
    });
    return map;
  }, [therapists]);

  const handleSaveLocation = async () => {
    if (!locName.trim()) return;

    if (editingLocation) {
      const { error } = await supabase.from("locations").update({
        name: locName, address: locAddress, phone: locPhone, email: locEmail,
        updated_at: new Date().toISOString(),
      }).eq("id", editingLocation.id);
      if (error) {
        toast({ title: "Error", description: "Failed to update location", variant: "destructive" });
      } else {
        toast({ title: "Updated", description: "Location updated successfully" });
      }
    } else {
      const { error } = await supabase.from("locations").insert({
        name: locName, address: locAddress, phone: locPhone, email: locEmail,
      });
      if (error) {
        toast({ title: "Error", description: "Failed to create location", variant: "destructive" });
      } else {
        toast({ title: "Created", description: "New storefront created successfully" });
      }
    }

    setLocDialogOpen(false);
    setEditingLocation(null);
    setLocName(""); setLocAddress(""); setLocPhone(""); setLocEmail("");
    queryClient.invalidateQueries({ queryKey: ["locations"] });
  };

  const handleEditLocation = (loc: Location) => {
    setEditingLocation(loc);
    setLocName(loc.name);
    setLocAddress(loc.address);
    setLocPhone(loc.phone);
    setLocEmail(loc.email);
    setLocDialogOpen(true);
  };

  const handleToggleLocation = async (loc: Location) => {
    await supabase.from("locations").update({ is_active: !loc.is_active, updated_at: new Date().toISOString() }).eq("id", loc.id);
    queryClient.invalidateQueries({ queryKey: ["locations"] });
    toast({ title: loc.is_active ? "Deactivated" : "Activated", description: `${loc.name} is now ${loc.is_active ? "inactive" : "active"}` });
  };

  const handleDeleteLocation = async (loc: Location) => {
    await supabase.from("locations").delete().eq("id", loc.id);
    queryClient.invalidateQueries({ queryKey: ["locations"] });
    toast({ title: "Deleted", description: `${loc.name} has been removed` });
  };

  const handleAddTherapist = async () => {
    if (!therapistName.trim()) return;
    const locationId = therapistLocationId === "unassigned" ? null : therapistLocationId;
    const { error } = await supabase.from("therapists").insert({
      name: therapistName,
      bio: therapistBio,
      specialties: therapistSpecialties.split(",").map(s => s.trim()).filter(Boolean),
      location_id: locationId,
    });
    if (error) {
      toast({ title: "Error", description: "Failed to add therapist", variant: "destructive" });
    } else {
      toast({ title: "Added", description: `${therapistName} added successfully` });
      setTherapistDialogOpen(false);
      setTherapistName(""); setTherapistBio(""); setTherapistSpecialties(""); setTherapistLocationId("unassigned");
      queryClient.invalidateQueries({ queryKey: ["therapists"] });
    }
  };

  const handleMoveTherapist = async (therapistId: string, newLocationId: string) => {
    const locationId = newLocationId === "unassigned" ? null : newLocationId;
    await supabase.from("therapists").update({ location_id: locationId }).eq("id", therapistId);
    queryClient.invalidateQueries({ queryKey: ["therapists"] });
    toast({ title: "Moved", description: "Therapist reassigned successfully" });
  };

  const handleDeleteTherapist = async (therapistId: string, name: string) => {
    await supabase.from("therapists").delete().eq("id", therapistId);
    queryClient.invalidateQueries({ queryKey: ["therapists"] });
    toast({ title: "Removed", description: `${name} has been removed` });
  };

  const handleCreateAdmin = async () => {
    if (!adminEmail || !adminPassword || !adminDisplayName) return;
    setIsCreatingAdmin(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await supabase.functions.invoke("create-admin-user", {
        body: {
          email: adminEmail,
          password: adminPassword,
          displayName: adminDisplayName,
          role: "store_admin",
          locationId: adminLocationId || null,
        },
      });

      if (resp.error || resp.data?.error) {
        toast({ title: "Error", description: resp.data?.error || resp.error?.message || "Failed to create admin", variant: "destructive" });
      } else {
        toast({ title: "Created", description: `Store admin ${adminDisplayName} (${adminEmail}) created successfully. They can log in at /admin/login` });
        setAdminDialogOpen(false);
        setAdminEmail(""); setAdminPassword(""); setAdminDisplayName(""); setAdminLocationId("");
        queryClient.invalidateQueries({ queryKey: ["admin_locations"] });
        queryClient.invalidateQueries({ queryKey: ["admin_profiles"] });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create admin";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
    setIsCreatingAdmin(false);
  };

  const handleAssignLocation = async () => {
    if (!assignAdminUserId || !assignLocationId) return;
    const { error } = await supabase.from("admin_locations").insert({
      user_id: assignAdminUserId,
      location_id: assignLocationId,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Assigned", description: "Admin assigned to location" });
      setAssignDialogOpen(false);
      setAssignAdminUserId(""); setAssignLocationId("");
      queryClient.invalidateQueries({ queryKey: ["admin_locations"] });
    }
  };

  const handleRemoveAdminLocation = async (id: string) => {
    await supabase.from("admin_locations").delete().eq("id", id);
    queryClient.invalidateQueries({ queryKey: ["admin_locations"] });
    toast({ title: "Removed", description: "Admin access removed from location" });
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading...</div>;
  }

  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full"><CardContent className="p-8 text-center">
          <h2 className="text-xl font-light mb-2" style={{ fontFamily: "'Cormorant', serif" }}>Access Denied</h2>
          <p className="text-muted-foreground text-sm mb-6">You don't have super admin access.</p>
          <Button variant="outline" asChild><Link to="/">Back to Site</Link></Button>
        </CardContent></Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin"><ArrowLeft className="h-4 w-4 mr-1" /> Dashboard</Link>
            </Button>
            <h1 className="text-xl font-medium" style={{ fontFamily: "'Cormorant', serif" }}>
              <Building2 className="h-5 w-5 inline mr-2" />Multi-Location Management
            </h1>
          </div>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="h-4 w-4 mr-1" /> Sign Out
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="locations" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="locations"><MapPin className="h-4 w-4 mr-1.5" />Locations</TabsTrigger>
            <TabsTrigger value="therapists"><Users className="h-4 w-4 mr-1.5" />Therapists</TabsTrigger>
            <TabsTrigger value="admins"><Settings className="h-4 w-4 mr-1.5" />Store Admins</TabsTrigger>
          </TabsList>

          {/* LOCATIONS TAB */}
          <TabsContent value="locations" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>Storefronts</h2>
              <Dialog open={locDialogOpen} onOpenChange={(open) => {
                setLocDialogOpen(open);
                if (!open) { setEditingLocation(null); setLocName(""); setLocAddress(""); setLocPhone(""); setLocEmail(""); }
              }}>
                <DialogTrigger asChild>
                  <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Storefront</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingLocation ? "Edit Storefront" : "Add New Storefront"}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div><Label>Store Name *</Label><Input value={locName} onChange={e => setLocName(e.target.value)} placeholder="Town SPA — Downtown" /></div>
                    <div><Label>Address</Label><Input value={locAddress} onChange={e => setLocAddress(e.target.value)} placeholder="123 Main St" /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><Label>Phone</Label><Input value={locPhone} onChange={e => setLocPhone(e.target.value)} placeholder="(555) 123-4567" /></div>
                      <div><Label>Email</Label><Input value={locEmail} onChange={e => setLocEmail(e.target.value)} placeholder="downtown@townspa.com" /></div>
                    </div>
                    <Button className="w-full" onClick={handleSaveLocation} disabled={!locName.trim()}>
                      {editingLocation ? "Update Storefront" : "Create Storefront"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {!locations?.length ? (
                <Card className="col-span-full"><CardContent className="p-8 text-center text-muted-foreground">
                  No storefronts yet. Click "Add Storefront" to create one.
                </CardContent></Card>
              ) : (
                locations.map((loc) => {
                  const locTherapists = therapistsByLocation[loc.id] || [];
                  const locAdmins = adminLocations?.filter(al => al.location_id === loc.id) || [];
                  return (
                    <Card key={loc.id} className={loc.is_active ? "" : "opacity-60"}>
                      <CardContent className="p-5 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium text-base" style={{ fontFamily: "'Cormorant', serif" }}>{loc.name}</h3>
                            {loc.address && <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><MapPin className="h-3 w-3" />{loc.address}</p>}
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${loc.is_active ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-700 border-red-200"}`}>
                            {loc.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span><Users className="h-3 w-3 inline mr-1" />{locTherapists.length} therapists</span>
                          <span>{locAdmins.length} admin(s)</span>
                          {loc.phone && <span>{loc.phone}</span>}
                        </div>
                        <div className="flex gap-2 pt-1">
                          <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => handleEditLocation(loc)}>
                            <Edit className="h-3 w-3 mr-1" /> Edit
                          </Button>
                          <Button variant="outline" size="sm" className="text-xs" onClick={() => handleToggleLocation(loc)}>
                            {loc.is_active ? "Deactivate" : "Activate"}
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="h-3 w-3" /></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete {loc.name}?</AlertDialogTitle>
                                <AlertDialogDescription>This will remove all data associated with this storefront.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteLocation(loc)}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>

          {/* THERAPISTS TAB */}
          <TabsContent value="therapists" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>Therapists by Location</h2>
              <Dialog open={therapistDialogOpen} onOpenChange={setTherapistDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Therapist</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Add Therapist</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div><Label>Name *</Label><Input value={therapistName} onChange={e => setTherapistName(e.target.value)} placeholder="Full name" /></div>
                    <div><Label>Location</Label>
                      <Select value={therapistLocationId} onValueChange={setTherapistLocationId}>
                        <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {locations?.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div><Label>Bio</Label><Input value={therapistBio} onChange={e => setTherapistBio(e.target.value)} placeholder="Short bio" /></div>
                    <div><Label>Specialties (comma-separated)</Label><Input value={therapistSpecialties} onChange={e => setTherapistSpecialties(e.target.value)} placeholder="Deep Tissue, Hot Stone" /></div>
                    <Button className="w-full" onClick={handleAddTherapist} disabled={!therapistName.trim()}>Add Therapist</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {locations?.map(loc => {
              const locTherapists = therapistsByLocation[loc.id] || [];
              return (
                <Card key={loc.id}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2" style={{ fontFamily: "'Cormorant', serif" }}>
                      <MapPin className="h-4 w-4" />{loc.name}
                      <span className="text-xs text-muted-foreground font-normal ml-2">({locTherapists.length} therapists)</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {locTherapists.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-2">No therapists assigned</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Specialties</TableHead>
                            <TableHead>Move To</TableHead>
                            <TableHead className="w-[60px]"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {locTherapists.map((t: Therapist) => (
                            <TableRow key={t.id}>
                              <TableCell className="font-medium text-sm">{t.name}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">{t.specialties?.join(", ") || "—"}</TableCell>
                              <TableCell>
                                <Select onValueChange={(val) => handleMoveTherapist(t.id, val)}>
                                  <SelectTrigger className="h-8 w-[160px] text-xs"><SelectValue placeholder="Move to..." /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="unassigned">Unassigned</SelectItem>
                                    {locations?.filter(l => l.id !== loc.id).map(l => (
                                      <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="h-3 w-3" /></Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Remove {t.name}?</AlertDialogTitle>
                                      <AlertDialogDescription>This therapist will be permanently removed.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleDeleteTherapist(t.id, t.name)}>Remove</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            {/* Unassigned therapists */}
            {(therapistsByLocation["unassigned"]?.length ?? 0) > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-muted-foreground" style={{ fontFamily: "'Cormorant', serif" }}>
                    Unassigned Therapists
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Specialties</TableHead>
                        <TableHead>Assign To</TableHead>
                        <TableHead className="w-[60px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {therapistsByLocation["unassigned"]!.map((t: Therapist) => (
                        <TableRow key={t.id}>
                          <TableCell className="font-medium text-sm">{t.name}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{t.specialties?.join(", ") || "—"}</TableCell>
                          <TableCell>
                            <Select onValueChange={(val) => handleMoveTherapist(t.id, val)}>
                              <SelectTrigger className="h-8 w-[160px] text-xs"><SelectValue placeholder="Assign to..." /></SelectTrigger>
                              <SelectContent>
                                {locations?.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="h-3 w-3" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Remove {t.name}?</AlertDialogTitle>
                                  <AlertDialogDescription>This therapist will be permanently removed.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDeleteTherapist(t.id, t.name)}>Remove</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ADMINS TAB */}
          <TabsContent value="admins" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-light" style={{ fontFamily: "'Cormorant', serif" }}>Store Admins</h2>
              <div className="flex gap-2">
                <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline"><MapPin className="h-4 w-4 mr-1" /> Assign Location</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Assign Admin to Location</DialogTitle></DialogHeader>
                    <div className="space-y-4">
                      <div><Label>Admin</Label>
                        <Select value={assignAdminUserId} onValueChange={setAssignAdminUserId}>
                          <SelectTrigger><SelectValue placeholder="Select admin" /></SelectTrigger>
                          <SelectContent>
                            {adminProfiles?.map(ap => (
                              <SelectItem key={ap.user_id} value={ap.user_id}>{ap.display_name} ({ap.email})</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div><Label>Location</Label>
                        <Select value={assignLocationId} onValueChange={setAssignLocationId}>
                          <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                          <SelectContent>
                            {locations?.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button className="w-full" onClick={handleAssignLocation} disabled={!assignAdminUserId || !assignLocationId}>
                        Assign
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                <Dialog open={adminDialogOpen} onOpenChange={setAdminDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><UserPlus className="h-4 w-4 mr-1" /> Create Store Admin</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Create Store Admin Account</DialogTitle></DialogHeader>
                    <div className="space-y-4">
                      <div><Label>Display Name *</Label><Input value={adminDisplayName} onChange={e => setAdminDisplayName(e.target.value)} placeholder="Manager name" /></div>
                      <div><Label>Email *</Label><Input type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder="manager@townspa.com" /></div>
                      <div><Label>Password *</Label><Input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="Min 6 characters" /></div>
                      <div><Label>Assign to Location (optional)</Label>
                        <Select value={adminLocationId} onValueChange={setAdminLocationId}>
                          <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                          <SelectContent>
                            {locations?.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button className="w-full" onClick={handleCreateAdmin} disabled={!adminEmail || !adminPassword || !adminDisplayName || isCreatingAdmin}>
                        {isCreatingAdmin ? "Creating..." : "Create Admin Account"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-muted-foreground mb-4">
                  Store admins can only access their assigned storefront(s). Use "Assign Location" to give an existing admin access to additional locations.
                </p>
                {!adminProfiles?.length ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No store admins created yet.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Assigned Locations</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {adminProfiles.map((ap) => {
                        const assignments = adminLocations?.filter(al => al.user_id === ap.user_id) || [];
                        return (
                          <TableRow key={ap.id}>
                            <TableCell className="font-medium text-sm">{ap.display_name}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{ap.email}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {assignments.length === 0 ? (
                                  <span className="text-xs text-muted-foreground">No locations assigned</span>
                                ) : (
                                  assignments.map(al => (
                                    <span key={al.id} className="inline-flex items-center gap-1 text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">
                                      {locations?.find(l => l.id === al.location_id)?.name || "Unknown"}
                                      <button
                                        onClick={() => handleRemoveAdminLocation(al.id)}
                                        className="text-muted-foreground hover:text-destructive ml-0.5"
                                      >
                                        ×
                                      </button>
                                    </span>
                                  ))
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-xs"
                                onClick={() => {
                                  setAssignAdminUserId(ap.user_id);
                                  setAssignDialogOpen(true);
                                }}
                              >
                                + Assign Location
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SuperAdminPage;
