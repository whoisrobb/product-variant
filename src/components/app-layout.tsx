import * as React from "react";
import { Link, Outlet } from "@tanstack/react-router";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { LayoutDashboard, Package } from "lucide-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
    return (
        <SidebarProvider>
            <div className="flex min-h-screen w-full">
                <Sidebar collapsible="icon">
                    <SidebarHeader>
                        <div className="flex items-center gap-2 px-4 py-2">
                            <Package className="h-6 w-6 text-primary" />
                            <span className="text-lg font-bold group-data-[collapsible=icon]:hidden">
                                Admin Panel
                            </span>
                        </div>
                    </SidebarHeader>
                    <SidebarContent>
                        <SidebarGroup>
                            <SidebarGroupLabel>Management</SidebarGroupLabel>
                            <SidebarGroupContent>
                                <SidebarMenu>
                                    <SidebarMenuItem>
                                        <SidebarMenuButton tooltip="Dashboard" render={<Link to="/" />}>
                                            <LayoutDashboard className="h-4 w-4" />
                                            <span>Dashboard</span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                    <SidebarMenuItem>
                                        <SidebarMenuButton tooltip="Products" render={<Link to="/products" />}>
                                            <Package className="h-4 w-4" />
                                            <span>Products</span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                </SidebarMenu>
                            </SidebarGroupContent>
                        </SidebarGroup>
                    </SidebarContent>
                    <SidebarRail />
                </Sidebar>
                <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 lg:px-6">
                        <SidebarTrigger />
                        <div className="flex items-center gap-4">
                            {/* User profile / theme toggle could go here */}
                        </div>
                    </header>
                    <div className="flex-1 overflow-y-auto p-4 lg:p-8">
                        <div className="mx-auto max-w-6xl w-full">
                            {children || <Outlet />}
                        </div>
                    </div>
                </main>
            </div>
        </SidebarProvider>
    );
}
