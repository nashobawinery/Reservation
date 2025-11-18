import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2, Upload, X } from "lucide-react";
import type { SiteSettings, InsertSiteSettings } from "@shared/schema";
import { insertSiteSettingsSchema } from "@shared/schema";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

export default function AdminSettings() {
  const { toast } = useToast();
  const [headerImageURL, setHeaderImageURL] = useState<string | null>(null);
  const [uploadingHeader, setUploadingHeader] = useState(false);

  const { data: settings, isLoading } = useQuery<SiteSettings>({
    queryKey: ["/api/settings"],
  });

  const form = useForm<InsertSiteSettings>({
    resolver: zodResolver(insertSiteSettingsSchema),
    values: settings ? {
      headerTitle: settings.headerTitle,
      headerSubtitle: settings.headerSubtitle,
      headerImageUrl: settings.headerImageUrl || "",
    } : {
      headerTitle: "",
      headerSubtitle: "",
      headerImageUrl: "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: InsertSiteSettings) => {
      // If header image was uploaded or deleted, save it first
      if (headerImageURL !== null) {
        await apiRequest("PUT", "/api/settings/image", { headerImageURL: headerImageURL || "" });
      }
      
      // Save regular settings (exclude headerImageUrl if image was updated)
      const settingsData = { ...data };
      if (headerImageURL !== null) {
        delete settingsData.headerImageUrl;
      }
      await apiRequest("PUT", "/api/settings", settingsData);
      
      // Reset upload state
      setHeaderImageURL(null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Settings Updated",
        description: "Site settings have been updated successfully",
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
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertSiteSettings) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Site Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage your website's header and branding
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Header Settings</CardTitle>
          <CardDescription>
            Customize the main header that appears on your landing page
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="headerTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Header Title *</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Nashoba Valley Winery" 
                        {...field} 
                        data-testid="input-header-title"
                      />
                    </FormControl>
                    <FormDescription>
                      The main title displayed in the header
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="headerSubtitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Header Subtitle *</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Experience the finest wines and dining" 
                        {...field} 
                        data-testid="input-header-subtitle"
                        rows={2}
                      />
                    </FormControl>
                    <FormDescription>
                      A brief subtitle or tagline for your winery
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4 rounded-md border p-4">
                <div>
                  <h3 className="text-sm font-medium mb-2">Header Background Image</h3>
                  <p className="text-sm text-muted-foreground mb-4">Upload header background image (max 10MB)</p>
                </div>

                <div className="space-y-3">
                  {settings?.headerImageUrl && !headerImageURL ? (
                    <div className="flex items-center gap-2">
                      <img 
                        src={settings.headerImageUrl} 
                        alt="Header" 
                        className="w-32 h-20 object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          setHeaderImageURL("");
                          toast({
                            title: "Image will be removed",
                            description: "Save the form to confirm deletion",
                          });
                        }}
                        data-testid="button-delete-header-image"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : uploadingHeader ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </div>
                  ) : headerImageURL ? (
                    <div className="flex items-center gap-2">
                      <img 
                        src={headerImageURL} 
                        alt="Header" 
                        className="w-32 h-20 object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setHeaderImageURL(null)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={10485760}
                      onGetUploadParameters={async () => {
                        setUploadingHeader(true);
                        const response = await apiRequest("POST", "/api/objects/upload", {});
                        const data = await response.json();
                        return { method: "PUT" as const, url: data.uploadURL };
                      }}
                      onComplete={(result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                        setUploadingHeader(false);
                        if (result.successful && result.successful.length > 0) {
                          const uploadedFile = result.successful[0];
                          console.log("Header upload result:", uploadedFile);
                          if (uploadedFile.uploadURL) {
                            setHeaderImageURL(uploadedFile.uploadURL);
                            toast({
                              title: "Image Uploaded",
                              description: "Header image uploaded successfully",
                            });
                          }
                        }
                      }}
                      variant="outline"
                      size="sm"
                    >
                      <Upload className="w-3 h-3 mr-2" />
                      Upload Header Image
                    </ObjectUploader>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending}
                  data-testid="button-save-settings"
                >
                  {updateMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Settings"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
