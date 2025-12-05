import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ExternalLink, Loader2, Upload, X } from "lucide-react";
import type { Experience, InsertExperience, TimeSlot } from "@shared/schema";
import { insertExperienceSchema } from "@shared/schema";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

import restaurantImage from "@assets/generated_images/Restaurant_dining_interior_65e74c26.png";
import tastingImage from "@assets/generated_images/Wine_tasting_glasses_e727eec6.png";
import barrelImage from "@assets/generated_images/Wine_barrel_room_1a89a6db.png";
import pavilionTastingImage from "@assets/generated_images/Outdoor_pavilion_tasting_5f38a008.png";
import knollImage from "@assets/generated_images/Knoll_outdoor_dining_vista_a227d3e7.png";
import pavilionSeatingImage from "@assets/generated_images/Pavilion_event_seating_6daeb5b9.png";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const EXPERIENCE_IMAGES: Record<string, string> = {
  "J's Restaurant": restaurantImage,
  "Winery Tastings": tastingImage,
  "Winery Tours": barrelImage,
  "Pavilion Tastings": pavilionTastingImage,
  "The Knoll Restaurant": knollImage,
  "Pavilion Seating": pavilionSeatingImage,
};

export default function AdminExperiences() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingExperience, setEditingExperience] = useState<Experience | null>(null);

  const { data: experiences, isLoading: experiencesLoading } = useQuery<Experience[]>({
    queryKey: ["/api/experiences"],
  });

  const handleEdit = (experience: Experience) => {
    setEditingExperience(experience);
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingExperience(null);
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold mb-2">Experiences</h1>
          <p className="text-muted-foreground">Manage your winery experiences and offerings</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAdd} data-testid="button-add-experience">
              <Plus className="w-4 h-4 mr-2" />
              Add Experience
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingExperience ? "Edit Experience" : "Add New Experience"}
              </DialogTitle>
              <DialogDescription>
                {editingExperience
                  ? "Update the details of this experience"
                  : "Create a new experience for your guests to book"}
              </DialogDescription>
            </DialogHeader>
            <ExperienceForm
              experience={editingExperience}
              onSuccess={() => {
                setIsDialogOpen(false);
                setEditingExperience(null);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      {experiencesLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <div className="aspect-[4/3] bg-muted animate-pulse" />
              <CardContent className="p-6">
                <div className="h-6 bg-muted rounded animate-pulse mb-3" />
                <div className="h-4 bg-muted rounded animate-pulse mb-2 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : experiences && experiences.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {experiences.map((experience) => (
            <ExperienceCard
              key={experience.id}
              experience={experience}
              onEdit={handleEdit}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No experiences yet</p>
            <Button onClick={handleAdd} data-testid="button-add-first">
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Experience
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ExperienceCard({ experience, onEdit }: { experience: Experience; onEdit: (exp: Experience) => void }) {
  const { toast } = useToast();

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/experiences/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/experiences"] });
      toast({
        title: "Experience Deleted",
        description: "The experience has been removed successfully",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <Card className="overflow-hidden">
      {experience.imageUrl && (
        <div className="aspect-[4/3] overflow-hidden">
          <img
            src={experience.imageUrl}
            alt={experience.name}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-sans text-xl font-semibold">{experience.name}</h3>
          <div className="flex gap-1">
            {experience.isExternal && (
              <Badge variant="secondary" className="text-xs">
                <ExternalLink className="w-3 h-3 mr-1" />
                External
              </Badge>
            )}
            {!experience.isActive && (
              <Badge variant="destructive" className="text-xs">Inactive</Badge>
            )}
          </div>
        </div>
        {(experience.shortDescription || experience.description) && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
            {experience.shortDescription || experience.description}
          </p>
        )}
        {!experience.isExternal && (
          <p className="text-sm font-medium mb-3">
            Type: {experience.reservationType === 'ticketed' ? 'Ticketed Event' : 'Table Reservation'}
          </p>
        )}
        {experience.price && (
          <p className="text-sm font-medium mb-4">
            ${parseFloat(experience.price).toFixed(2)} per person
          </p>
        )}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onEdit(experience)}
            data-testid={`button-edit-${experience.id}`}
          >
            <Pencil className="w-3 h-3 mr-1" />
            Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                size="sm"
                disabled={deleteMutation.isPending}
                data-testid={`button-delete-${experience.id}`}
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Trash2 className="w-3 h-3" />
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Experience?</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{experience.name}"? This action cannot be undone and will also delete all associated time slots and reservations.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate(experience.id)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

function ExperienceForm({ experience, onSuccess }: { experience: Experience | null; onSuccess: () => void }) {
  const { toast } = useToast();
  const [selectedDays, setSelectedDays] = useState<number[]>(experience ? [] : []);
  const [timeSlots, setTimeSlots] = useState<string[]>([]);
  const [capacity, setCapacity] = useState<string>("");
  const [primaryImageURL, setPrimaryImageURL] = useState<string | null>(null);
  const [secondaryImageURL, setSecondaryImageURL] = useState<string | null>(null);
  const [uploadingPrimary, setUploadingPrimary] = useState(false);
  const [uploadingSecondary, setUploadingSecondary] = useState(false);

  const { data: locations } = useQuery<{ id: string; name: string; isActive: boolean }[]>({
    queryKey: ["/api/locations"],
  });

  const form = useForm<InsertExperience>({
    resolver: zodResolver(insertExperienceSchema),
    defaultValues: experience ? {
      name: experience.name,
      shortDescription: experience.shortDescription || "",
      longDescription: experience.longDescription || "",
      imageUrl: experience.imageUrl || "",
      locationId: experience.locationId || undefined,
      isExternal: experience.isExternal,
      externalUrl: experience.externalUrl || "",
      reservationType: experience.reservationType || undefined,
      price: experience.price || undefined,
      advanceBookingDays: experience.advanceBookingDays || undefined,
      displayOrder: experience.displayOrder,
      isActive: experience.isActive,
      showPrice: experience.showPrice ?? true,
      pointsEarned: experience.pointsEarned ?? 0,
    } : {
      name: "",
      shortDescription: "",
      longDescription: "",
      imageUrl: "",
      locationId: undefined,
      isExternal: false,
      externalUrl: "",
      reservationType: undefined,
      price: undefined,
      advanceBookingDays: undefined,
      displayOrder: 0,
      isActive: true,
      showPrice: true,
      pointsEarned: 0,
    },
  });

  const isExternal = form.watch("isExternal");
  const reservationType = form.watch("reservationType");

  const saveMutation = useMutation({
    mutationFn: async (data: InsertExperience) => {
      let savedExperience;
      if (experience) {
        await apiRequest("PUT", `/api/experiences/${experience.id}`, data);
        savedExperience = experience;
      } else {
        const response = await apiRequest("POST", "/api/experiences", data);
        savedExperience = await response.json();
      }

      // Upload images if URLs are changed (including deletion)
      if ((primaryImageURL !== null || secondaryImageURL !== null) && savedExperience) {
        const imageData: { primaryImageURL?: string | null; secondaryImageURL?: string | null } = {};
        if (primaryImageURL !== null) imageData.primaryImageURL = primaryImageURL || "";
        if (secondaryImageURL !== null) imageData.secondaryImageURL = secondaryImageURL || "";
        
        const response = await apiRequest("PUT", `/api/experiences/${savedExperience.id}/images`, imageData);
        savedExperience = await response.json();
      }

      return savedExperience;
    },
    onSuccess: async (savedExperience) => {
      // If ticketed event and not editing, create time slots
      if (!experience && reservationType === 'ticketed' && selectedDays.length > 0 && timeSlots.length > 0 && savedExperience) {
        try {
          await apiRequest("POST", `/api/experiences/${savedExperience.id}/timeslots`, {
            days: selectedDays,
            times: timeSlots,
            capacity: parseInt(capacity) || 30,
          });
        } catch (error) {
          console.error("Error creating time slots:", error);
        }
      }
      
      // Reset image upload states
      setPrimaryImageURL(null);
      setSecondaryImageURL(null);
      
      queryClient.invalidateQueries({ queryKey: ["/api/experiences"] });
      toast({
        title: experience ? "Experience Updated" : "Experience Created",
        description: `The experience has been ${experience ? "updated" : "created"} successfully`,
      });
      onSuccess();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertExperience) => {
    // Set image URL based on name if not provided
    if (!data.imageUrl && EXPERIENCE_IMAGES[data.name]) {
      data.imageUrl = EXPERIENCE_IMAGES[data.name];
    }
    saveMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Experience Name *</FormLabel>
              <FormControl>
                <Input placeholder="Winery Tours" {...field} data-testid="input-name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="shortDescription"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Short Description</FormLabel>
              <FormControl>
                <Textarea
                  maxLength={200}
                  placeholder="A guided tour through our vineyard and production facilities..."
                  {...field}
                  value={field.value || ""}
                  data-testid="input-short-description"
                  rows={2}
                />
              </FormControl>
              <FormDescription>Max 200 characters - shown on experience cards</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="longDescription"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Long Description</FormLabel>
              <FormControl>
                <Textarea
                  maxLength={1000}
                  placeholder="Detailed description of the experience including what to expect, duration, pricing details, etc..."
                  {...field}
                  value={field.value || ""}
                  data-testid="input-long-description"
                  rows={4}
                />
              </FormControl>
              <FormDescription>Max 1000 characters - shown on booking page</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4 rounded-md border p-4">
          <div>
            <h3 className="text-sm font-medium mb-2">Images</h3>
            <p className="text-sm text-muted-foreground mb-4">Upload experience images (max 10MB each)</p>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">Primary Image</label>
                {uploadingPrimary ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </div>
                ) : primaryImageURL !== null ? (
                  primaryImageURL ? (
                    <div className="flex items-center gap-2">
                      <img 
                        src={primaryImageURL} 
                        alt="Primary (new upload)" 
                        className="w-20 h-20 object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPrimaryImageURL(null)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={10485760}
                      onGetUploadParameters={async () => {
                        const response = await apiRequest("POST", "/api/objects/upload", {});
                        const data = await response.json();
                        return { method: "PUT" as const, url: data.uploadURL };
                      }}
                      onComplete={(result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                        setUploadingPrimary(false);
                        if (result.successful && result.successful.length > 0) {
                          const uploadedFile = result.successful[0];
                          console.log("Upload result:", uploadedFile);
                          if (uploadedFile.uploadURL) {
                            setPrimaryImageURL(uploadedFile.uploadURL);
                            toast({
                              title: "Image Uploaded",
                              description: "Primary image uploaded successfully. Save to confirm.",
                            });
                          }
                        }
                      }}
                      variant="outline"
                      size="sm"
                    >
                      <Upload className="w-3 h-3 mr-2" />
                      Upload Primary
                    </ObjectUploader>
                  )
                ) : experience?.primaryImageKey ? (
                  <div className="flex items-center gap-2">
                    <img 
                      src={experience.primaryImageKey} 
                      alt="Primary" 
                      className="w-20 h-20 object-cover rounded-md border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setPrimaryImageURL("");
                        toast({
                          title: "Image will be removed",
                          description: "Save the form to confirm deletion",
                        });
                      }}
                      data-testid="button-delete-primary-image"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ) : (
                  <ObjectUploader
                    maxNumberOfFiles={1}
                    maxFileSize={10485760}
                    onGetUploadParameters={async () => {
                      const response = await apiRequest("POST", "/api/objects/upload", {});
                      const data = await response.json();
                      return { method: "PUT" as const, url: data.uploadURL };
                    }}
                    onComplete={(result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                      setUploadingPrimary(false);
                      if (result.successful && result.successful.length > 0) {
                        const uploadedFile = result.successful[0];
                        console.log("Upload result:", uploadedFile);
                        if (uploadedFile.uploadURL) {
                          setPrimaryImageURL(uploadedFile.uploadURL);
                          toast({
                            title: "Image Uploaded",
                            description: "Primary image uploaded successfully. Save to confirm.",
                          });
                        }
                      }
                    }}
                    variant="outline"
                    size="sm"
                  >
                    <Upload className="w-3 h-3 mr-2" />
                    Upload Primary
                  </ObjectUploader>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">Secondary Image</label>
                {uploadingSecondary ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </div>
                ) : secondaryImageURL !== null ? (
                  secondaryImageURL ? (
                    <div className="flex items-center gap-2">
                      <img 
                        src={secondaryImageURL} 
                        alt="Secondary (new upload)" 
                        className="w-20 h-20 object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSecondaryImageURL(null)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={10485760}
                      onGetUploadParameters={async () => {
                        const response = await apiRequest("POST", "/api/objects/upload", {});
                        const data = await response.json();
                        return { method: "PUT" as const, url: data.uploadURL };
                      }}
                      onComplete={(result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                        setUploadingSecondary(false);
                        if (result.successful && result.successful.length > 0 && result.successful[0].uploadURL) {
                          setSecondaryImageURL(result.successful[0].uploadURL);
                          toast({
                            title: "Image Uploaded",
                            description: "Secondary image uploaded successfully. Save to confirm.",
                          });
                        }
                      }}
                      variant="outline"
                      size="sm"
                    >
                      <Upload className="w-3 h-3 mr-2" />
                      Upload Secondary
                    </ObjectUploader>
                  )
                ) : experience?.secondaryImageKey ? (
                  <div className="flex items-center gap-2">
                    <img 
                      src={experience.secondaryImageKey} 
                      alt="Secondary" 
                      className="w-20 h-20 object-cover rounded-md border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setSecondaryImageURL("");
                        toast({
                          title: "Image will be removed",
                          description: "Save the form to confirm deletion",
                        });
                      }}
                      data-testid="button-delete-secondary-image"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ) : (
                  <ObjectUploader
                    maxNumberOfFiles={1}
                    maxFileSize={10485760}
                    onGetUploadParameters={async () => {
                      const response = await apiRequest("POST", "/api/objects/upload", {});
                      const data = await response.json();
                      return { method: "PUT" as const, url: data.uploadURL };
                    }}
                    onComplete={(result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                      setUploadingSecondary(false);
                      if (result.successful && result.successful.length > 0 && result.successful[0].uploadURL) {
                        setSecondaryImageURL(result.successful[0].uploadURL);
                        toast({
                          title: "Image Uploaded",
                          description: "Secondary image uploaded successfully. Save to confirm.",
                        });
                      }
                    }}
                    variant="outline"
                    size="sm"
                  >
                    <Upload className="w-3 h-3 mr-2" />
                    Upload Secondary
                  </ObjectUploader>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-md border p-4">
          <div>
            <h3 className="text-sm font-medium mb-2">Custom Messages</h3>
            <p className="text-sm text-muted-foreground mb-4">Set custom messages to display when reservations are unavailable</p>
          </div>

          <FormField
            control={form.control}
            name="closedMessage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location Closed Message</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Sorry, we're closed on Mondays and Tuesdays"
                    {...field}
                    value={field.value || ""}
                    data-testid="input-closed-message"
                    rows={2}
                  />
                </FormControl>
                <FormDescription>Message displayed when the location is closed</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="fullyBookedMessage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Fully Booked Message</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="All reservations are taken for this date. Please check the waitlist."
                    {...field}
                    value={field.value || ""}
                    data-testid="input-fully-booked-message"
                    rows={2}
                  />
                </FormControl>
                <FormDescription>Message displayed when all time slots are fully booked</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="privateEventMessage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Private Event Message</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Closed for a private event"
                    {...field}
                    value={field.value || ""}
                    data-testid="input-private-event-message"
                    rows={2}
                  />
                </FormControl>
                <FormDescription>Message displayed when a private event is scheduled</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="isExternal"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-md border p-4">
              <div className="space-y-0.5">
                <FormLabel>External Platform</FormLabel>
                <FormDescription>
                  Is this hosted on another platform (OpenTable, Toasttab, etc)?
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="switch-external"
                />
              </FormControl>
            </FormItem>
          )}
        />

        {isExternal ? (
          <FormField
            control={form.control}
            name="externalUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>External URL *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="https://..."
                    {...field}
                    value={field.value || ""}
                    data-testid="input-external-url"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <>
            <FormField
              control={form.control}
              name="locationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || ""}>
                    <FormControl>
                      <SelectTrigger data-testid="select-location">
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {locations?.filter(l => l.isActive).map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          {location.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Required for internal bookings - this location's settings will determine availability
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reservationType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reservation Type *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || ""}>
                    <FormControl>
                      <SelectTrigger data-testid="select-type">
                        <SelectValue placeholder="Select reservation type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="ticketed">Ticketed Event</SelectItem>
                      <SelectItem value="table">Table Reservation</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price per Person</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...field}
                      value={field.value || ""}
                      data-testid="input-price"
                    />
                  </FormControl>
                  <FormDescription>
                    Enter 0 for free experiences. If Show Price is off, payment collected at door.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="pointsEarned"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Loyalty Points Earned</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="0"
                      {...field}
                      value={field.value ?? 0}
                      onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                      data-testid="input-points-earned"
                    />
                  </FormControl>
                  <FormDescription>
                    Points customers earn when booking this experience
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {reservationType === 'ticketed' && (
              <>
                <FormField
                  control={form.control}
                  name="advanceBookingDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Advance Booking Window (Days)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="30"
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                          data-testid="input-advance-booking-days"
                        />
                      </FormControl>
                      <FormDescription>
                        Maximum days in advance tickets can be purchased (leave empty for no limit)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {!experience && (
                  <>
                    <div className="space-y-3">
                      <FormLabel>Days Offered</FormLabel>
                      <div className="grid grid-cols-2 gap-3">
                        {DAYS_OF_WEEK.map((day) => (
                          <div key={day.value} className="flex items-center space-x-2">
                            <Checkbox
                              id={`day-${day.value}`}
                              checked={selectedDays.includes(day.value)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedDays([...selectedDays, day.value]);
                                } else {
                                  setSelectedDays(selectedDays.filter(d => d !== day.value));
                                }
                              }}
                              data-testid={`checkbox-day-${day.value}`}
                            />
                            <label
                              htmlFor={`day-${day.value}`}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {day.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <FormLabel>Time Slots (comma-separated, e.g., 13:00, 15:00)</FormLabel>
                      <Input
                        placeholder="13:00, 15:00"
                        onChange={(e) => {
                          const times = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
                          setTimeSlots(times);
                        }}
                        data-testid="input-time-slots"
                      />
                    </div>

                    <div className="space-y-2">
                      <FormLabel>Capacity per Time Slot</FormLabel>
                      <Input
                        type="number"
                        placeholder="30"
                        value={capacity}
                        onChange={(e) => setCapacity(e.target.value)}
                        data-testid="input-capacity"
                      />
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        <FormField
          control={form.control}
          name="showPrice"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-md border p-4">
              <div className="space-y-0.5">
                <FormLabel>Show Price</FormLabel>
                <FormDescription>
                  Display price on public booking page
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="switch-show-price"
                />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="displayOrder"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display Order</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  {...field}
                  value={field.value ?? 0}
                  onChange={(e) => {
                    const value = parseInt(e.target.value);
                    field.onChange(isNaN(value) ? 0 : Math.max(0, value));
                  }}
                  data-testid="input-display-order"
                />
              </FormControl>
              <FormDescription>
                Lower numbers appear first on the landing page (e.g., 0, 1, 2...)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-md border p-4">
              <div className="space-y-0.5">
                <FormLabel>Active</FormLabel>
                <FormDescription>
                  Display this experience on the public booking page
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="switch-active"
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex gap-3">
          <Button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex-1"
            data-testid="button-save"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : experience ? (
              "Update Experience"
            ) : (
              "Create Experience"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
