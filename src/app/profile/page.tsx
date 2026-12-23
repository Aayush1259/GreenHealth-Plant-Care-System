"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Camera, LogOut, Settings, Lock, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from '@/hooks/use-toast';
import { Icons } from '@/components/icons';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useAuth } from '@/contexts/AuthContext';
import { useRequireUser } from '@/hooks/use-require-user';
import { requestNotificationPermission } from '@/lib/notifications';
import { uploadImage } from '@/lib/cloudinary-client';
import { readPhoto } from '@/lib/photo';
import { getInitials } from '@/lib/utils';
import { BottomNavbar } from '@/components/BottomNavbar';
import { LoadingSpinner } from '@/components/LoadingSpinner';

// Import the user service
import { updateUserProfile } from '@/services/user-service';

// Define a schema for profile form validation
const profileFormSchema = z.object({
  displayName: z.string().min(2, { message: "Display name must be at least 2 characters" }),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function ProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const user = useRequireUser();
  const { userProfile, logOut, updateUser } = useAuth();
  const [imageUrl, setImageUrl] = useState('');
  const [imageLoading, setImageLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [prefLoading, setPrefLoading] = useState(false);
  const [pushNotifications, setPushNotifications] = useState(true);

  // Initialize the form with validation
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      displayName: '',
    },
  });

  useEffect(() => {
    if (user) form.reset({ displayName: user.displayName || '' });
  }, [user, form]);

  // Separate from the form, so a profile that arrives late never wipes what someone is typing
  useEffect(() => {
    setImageUrl(userProfile?.photoURL || user?.photoURL || '');
    setPushNotifications(userProfile?.pushNotifications ?? true);
  }, [user, userProfile]);

  if (!user) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Icons.spinner className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const onSubmit = async (data: ProfileFormValues) => {
    setFormLoading(true);
    try {
      // If values haven't changed, don't update
      if (data.displayName === user.displayName) {
        toast({
          title: "No Changes",
          description: "No changes were detected.",
        });
        setFormLoading(false);
        return;
      }
      
      await updateUser({ displayName: data.displayName });
      form.reset({ displayName: data.displayName });
      
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
    } catch (error: any) {
      console.error('Profile update error:', error);
      toast({
        variant: "destructive",
        title: "Update Error",
        description: "Your profile could not be saved. Please try again.",
      });
    } finally {
      setFormLoading(false);
    }
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImageLoading(true);
    try {
      const upload = await uploadImage(await readPhoto(file, 480));
      if (!upload.success) throw new Error('The picture could not be stored. Please try again.');
      await updateUserProfile(user.uid, { photoURL: upload.url });
      setImageUrl(upload.url);
      toast({ title: 'Profile picture updated' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Picture not changed', description: (error as Error).message });
    } finally {
      setImageLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      toast({
        title: "Signed Out",
        description: "You have been successfully signed out.",
      });
      router.push('/login');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Sign Out Error",
        description: error.message || "Failed to sign out.",
      });
    }
  };

  // Add savePreferences function
  const savePreferences = async () => {
    if (!user) return;
    
    setPrefLoading(true);
    try {
      await updateUserProfile(user.uid, { pushNotifications });
      if (pushNotifications && !(await requestNotificationPermission())) {
        toast({
          title: 'Saved, but notifications are blocked',
          description: 'Allow notifications for this site in your browser settings to see reminders.',
        });
        return;
      }

      toast({
        title: "Preferences Updated",
        description: pushNotifications ? "You will see reminders when they are due." : "Reminder notifications are off.",
      });
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast({
        variant: "destructive",
        title: "Save Error",
        description: "Failed to save preferences.",
      });
    } finally {
      setPrefLoading(false);
    }
  };

  return (
    <div className={"min-h-dvh bg-background pt-6 pb-24 px-4"}>
      {/* Header */}
      <header className="text-center mb-6">
        <h1 className="text-3xl font-bold text-green-700">Profile</h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
      </header>

      <div className="max-w-md sm:max-w-xl mx-auto">
        {/* Profile Header */}
        <Card className="border-green-100 shadow-sm mb-6">
          <CardContent className="pt-6 pb-4 text-center">
            <div className="relative mx-auto mb-4">
              <Avatar className="h-24 w-24 mx-auto mb-2 border-4 border-white shadow-md">
                {imageUrl ? (
                  <AvatarImage src={imageUrl} alt={user.displayName || "User"} />
                ) : (
                  <AvatarFallback className="bg-green-100 text-green-800 text-xl">
                    {getInitials(user.displayName || user.email || "User")}
                  </AvatarFallback>
                )}
                {imageLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full">
                    <Loader2 className="h-8 w-8 animate-spin text-white" />
                  </div>
                )}
              </Avatar>
              <div className="absolute bottom-0 right-0">
                <label htmlFor="profile-image" className="cursor-pointer">
                  <div className="h-8 w-8 rounded-full bg-green-600 flex items-center justify-center text-white shadow-md">
                    <Camera className="h-4 w-4" />
                  </div>
                  <input 
                    id="profile-image" 
                    type="file" 
                    accept="image/*" 
                    onChange={handleImageChange}
                    className="hidden"
                    aria-label="Upload profile image"
                  />
                </label>
              </div>
            </div>
            <h2 className="text-xl font-semibold">{user.displayName || 'User'}</h2>
            <p className="text-muted-foreground text-sm">{user.email}</p>
            <div className="flex justify-center mt-3">
              <Badge variant="outline" className="bg-green-50 text-green-700 text-xs font-medium px-3 py-1 border-green-200 rounded-full">
                Plant Enthusiast
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for different sections */}
        <Tabs defaultValue="account" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
          
          {/* Account Tab */}
          <TabsContent value="account">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <Card className="border-green-100 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xl text-green-700 flex items-center gap-2">
                      <User className="h-5 w-5" /> Account Details
                    </CardTitle>
                    <CardDescription>
                      Update your personal information
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-0">
                    <FormField
                      control={form.control}
                      name="displayName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Display Name</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              className="focus:border-green-500 focus:ring-green-500"
                              disabled={formLoading}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="space-y-2">
                      <Label htmlFor="profile-email">Email</Label>
                      <Input id="profile-email" type="email" value={user.email ?? ''} readOnly className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">
                        Your garden belongs to this email, so it cannot be changed here.
                      </p>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      type="submit" 
                      disabled={formLoading || !form.formState.isDirty} 
                      className="w-full bg-green-700 hover:bg-green-800"
                    >
                      {formLoading ? (
                        <>
                          <Icons.spinner className="mr-2 h-4 w-4 animate-spin" /> 
                          Updating...
                        </>
                      ) : (
                        'Save Changes'
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </form>
            </Form>
            
            <Card className="border-green-100 shadow-sm mt-6">
              <CardHeader className="pb-2">
                <CardTitle className="text-xl text-green-700 flex items-center gap-2">
                  <Lock className="h-5 w-5" /> Security
                </CardTitle>
                <CardDescription>
                  Manage your account security
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => router.push('/change-password')}
                >
                  <Lock className="h-4 w-4 mr-2 text-green-600" />
                  Change Password
                </Button>
              </CardContent>
            </Card>
            
            <Card className="border-red-100 shadow-sm mt-6">
              <CardHeader className="pb-2">
                <CardTitle className="text-xl text-red-600 flex items-center gap-2">
                  <LogOut className="h-5 w-5" /> Sign Out
                </CardTitle>
                <CardDescription>
                  Sign out from your account
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Button 
                  variant="destructive" 
                  className="w-full"
                  onClick={handleSignOut}
                >
                  Sign Out
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card className="border-green-100 shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl text-green-700 flex items-center gap-2">
                  <Settings className="h-5 w-5" /> Preferences
                </CardTitle>
                <CardDescription>
                  Configure your app preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="push-notifications" className="text-base font-medium">Reminder notifications</Label>
                    <p className="text-sm text-muted-foreground">Show a notification when a plant care reminder is due</p>
                  </div>
                  <Switch 
                    id="push-notifications" 
                    checked={pushNotifications} 
                    onCheckedChange={setPushNotifications} 
                    
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full bg-green-700 hover:bg-green-800"
                  onClick={savePreferences}
                  disabled={prefLoading}
                >
                  {prefLoading ? (
                    <>
                      <LoadingSpinner className="mr-2" /> Saving...
                    </>
                  ) : (
                    'Save Preferences'
                  )}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Bottom Navigation */}
      <BottomNavbar />
    </div>
  );
} 