/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Login Page - User authentication with MFA support
 * @module pages/login
 * @author Averox Ltd Development Team
 */

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, AlertCircle, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import averoxLogo from "@assets/averox_logo_origingal_file_1768895505113.png";

interface LoginProps {
  onLoginSuccess: () => void;
}

export default function LoginPage({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showSignUp, setShowSignUp] = useState(false);
  const [signUpSuccess, setSignUpSuccess] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);

  // Sign up form state
  const [signUpData, setSignUpData] = useState({
    fullName: "",
    email: "",
    phone: "",
    username: "",
    password: "",
    confirmPassword: "",
    roleId: "",
    departmentId: "",
  });

  // Fetch public roles and departments for sign up
  const { data: publicRoles = [] } = useQuery<{id: string, name: string, description: string}[]>({
    queryKey: ["/api/public/roles"],
    enabled: showSignUp,
  });

  const { data: publicDepartments = [] } = useQuery<{id: string, name: string}[]>({
    queryKey: ["/api/public/departments"],
    enabled: showSignUp,
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", credentials);
      return response.json();
    },
    onSuccess: async (data) => {
      if (data.success) {
        await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        onLoginSuccess();
      } else {
        setError(data.error || "Login failed");
      }
    },
    onError: (err: any) => {
      setError(err.message || "Login failed. Please try again.");
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: typeof signUpData) => {
      const response = await apiRequest("POST", "/api/auth/register", {
        username: data.username,
        password: data.password,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        roleId: data.roleId || null,
        departmentId: data.departmentId || null,
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        setSignUpSuccess(true);
        setError("");
      } else {
        setError(data.error || "Registration failed");
      }
    },
    onError: (err: any) => {
      setError(err.message || "Registration failed. Please try again.");
    },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest("POST", "/api/auth/forgot-password", { email });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        setForgotPasswordSuccess(true);
        setError("");
      }
    },
    onError: (err: any) => {
      setError(err.message || "Failed to send reset link. Please try again.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password");
      return;
    }
    
    loginMutation.mutate({ username: username.trim(), password });
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!signUpData.fullName.trim() || !signUpData.username.trim() || !signUpData.password.trim()) {
      setError("Full name, username, and password are required");
      return;
    }

    if (signUpData.password !== signUpData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (signUpData.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    registerMutation.mutate(signUpData);
  };

  const formatRoleName = (name: string) => {
    return name.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  };

  // Handle forgot password submit
  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!forgotPasswordEmail.trim()) {
      setError("Please enter your email address");
      return;
    }
    forgotPasswordMutation.mutate(forgotPasswordEmail);
  };

  // Forgot password view
  if (showForgotPassword) {
    if (forgotPasswordSuccess) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center space-y-4">
              <div className="mx-auto">
                <img 
                  src={averoxLogo} 
                  alt="Averox Legal" 
                  className="h-16 w-auto object-contain"
                />
              </div>
              <div className="flex justify-center">
                <CheckCircle2 className="h-16 w-16 text-green-500" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">Check Your Email</CardTitle>
                <CardDescription className="mt-2">
                  If an account exists with this email, you will receive password reset instructions shortly.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full"
                onClick={() => {
                  setShowForgotPassword(false);
                  setForgotPasswordSuccess(false);
                  setForgotPasswordEmail("");
                }}
                data-testid="button-back-to-login"
              >
                Back to Sign In
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto">
              <img 
                src={averoxLogo} 
                alt="Averox Legal" 
                className="h-16 w-auto object-contain"
              />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">Reset Password</CardTitle>
              <CardDescription className="mt-2">
                Enter your email address to receive password reset instructions
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email Address</Label>
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="Enter your email"
                  value={forgotPasswordEmail}
                  onChange={(e) => setForgotPasswordEmail(e.target.value)}
                  disabled={forgotPasswordMutation.isPending}
                  data-testid="input-reset-email"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full" 
                disabled={forgotPasswordMutation.isPending}
                data-testid="button-send-reset"
              >
                {forgotPasswordMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setShowForgotPassword(false);
                  setError("");
                  setForgotPasswordEmail("");
                }}
                data-testid="button-back-to-login"
              >
                Back to Sign In
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Contact your system administrator if you need assistance.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Sign up success view
  if (signUpSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto">
              <img 
                src={averoxLogo} 
                alt="Averox Legal" 
                className="h-16 w-auto object-contain"
              />
            </div>
            <div className="flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">Registration Submitted</CardTitle>
              <CardDescription className="mt-2">
                Your account registration has been submitted and is pending admin approval. 
                You will be notified once your account is approved.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Button
              className="w-full"
              onClick={() => {
                setShowSignUp(false);
                setSignUpSuccess(false);
                setSignUpData({
                  fullName: "",
                  email: "",
                  phone: "",
                  username: "",
                  password: "",
                  confirmPassword: "",
                  roleId: "",
                  departmentId: "",
                });
              }}
              data-testid="button-back-to-login-after-signup"
            >
              Back to Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Sign up form view
  if (showSignUp) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4 py-8">
        <Card className="w-full max-w-lg">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto">
              <img 
                src={averoxLogo} 
                alt="Averox Legal" 
                className="h-16 w-auto object-contain"
              />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold">Create Account</CardTitle>
              <CardDescription className="mt-2">
                Fill in your details to register. Your account will require admin approval.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignUp} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    value={signUpData.fullName}
                    onChange={(e) => setSignUpData({ ...signUpData, fullName: e.target.value })}
                    disabled={registerMutation.isPending}
                    data-testid="input-signup-fullname"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={signUpData.email}
                    onChange={(e) => setSignUpData({ ...signUpData, email: e.target.value })}
                    disabled={registerMutation.isPending}
                    data-testid="input-signup-email"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter phone number"
                    value={signUpData.phone}
                    onChange={(e) => setSignUpData({ ...signUpData, phone: e.target.value })}
                    disabled={registerMutation.isPending}
                    data-testid="input-signup-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signupUsername">Username *</Label>
                  <Input
                    id="signupUsername"
                    type="text"
                    placeholder="Choose a username"
                    value={signUpData.username}
                    onChange={(e) => setSignUpData({ ...signUpData, username: e.target.value })}
                    disabled={registerMutation.isPending}
                    data-testid="input-signup-username"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="signupPassword">Password *</Label>
                  <Input
                    id="signupPassword"
                    type="password"
                    placeholder="Create a password"
                    value={signUpData.password}
                    onChange={(e) => setSignUpData({ ...signUpData, password: e.target.value })}
                    disabled={registerMutation.isPending}
                    data-testid="input-signup-password"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm password"
                    value={signUpData.confirmPassword}
                    onChange={(e) => setSignUpData({ ...signUpData, confirmPassword: e.target.value })}
                    disabled={registerMutation.isPending}
                    data-testid="input-signup-confirm-password"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="roleId">Requested Role</Label>
                  <Select 
                    value={signUpData.roleId} 
                    onValueChange={(value) => setSignUpData({ ...signUpData, roleId: value })}
                    disabled={registerMutation.isPending}
                  >
                    <SelectTrigger data-testid="select-signup-role">
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      {publicRoles.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {formatRoleName(role.name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="departmentId">Department</Label>
                  <Select 
                    value={signUpData.departmentId} 
                    onValueChange={(value) => setSignUpData({ ...signUpData, departmentId: value })}
                    disabled={registerMutation.isPending}
                  >
                    <SelectTrigger data-testid="select-signup-department">
                      <SelectValue placeholder="Select a department" />
                    </SelectTrigger>
                    <SelectContent>
                      {publicDepartments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                * Required fields. Your account will be reviewed by an administrator before activation.
              </p>

              <Button
                type="submit"
                className="w-full"
                disabled={registerMutation.isPending}
                data-testid="button-signup"
              >
                {registerMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>

              <div className="text-center">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-sm"
                  onClick={() => {
                    setShowSignUp(false);
                    setError("");
                  }}
                  data-testid="button-back-to-login-from-signup"
                >
                  Already have an account? Sign In
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Login form view
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto">
            <img 
              src={averoxLogo} 
              alt="Averox Legal" 
              className="h-16 w-auto object-contain"
            />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold">Averox Legal</CardTitle>
            <CardDescription className="mt-2">
              Court Case Management System
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loginMutation.isPending}
                data-testid="input-username"
                autoComplete="username"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loginMutation.isPending}
                  data-testid="input-password"
                  autoComplete="current-password"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-password"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked === true)}
                  data-testid="checkbox-remember-me"
                />
                <Label htmlFor="remember" className="text-sm font-normal cursor-pointer">
                  Remember me
                </Label>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="px-0 text-sm h-auto hover:bg-transparent underline-offset-4 hover:underline"
                onClick={() => setShowForgotPassword(true)}
                data-testid="button-forgot-password"
              >
                Forgot password?
              </Button>
            </div>
            
            <Button
              type="submit"
              className="w-full"
              disabled={loginMutation.isPending}
              data-testid="button-login"
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                setShowSignUp(true);
                setError("");
              }}
              data-testid="button-show-signup"
            >
              Create New Account
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
