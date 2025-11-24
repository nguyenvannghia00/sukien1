import { useState, useEffect } from "react";
import { AppSidebar } from "./components/AppSidebar";
import { Calendar } from "./components/Calendar";
import { EventList } from "./components/EventList";
import { EventForm } from "./components/EventForm";
import { EventDetails } from "./components/EventDetails";
import { AuthForm } from "./components/AuthForm";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import {
    SidebarProvider,
    SidebarTrigger,
} from "./components/ui/sidebar";
import { Separator } from "./components/ui/separator";
import {
    CalendarDays,
    List,
    Plus,
    BarChart3,
    LogOut,
} from "lucide-react";
import { Button } from "./components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "./components/ui/card";
import { eventService, Event } from "./services/eventService";
import { toast, Toaster } from "sonner@2.0.3";

// Event interface moved to services/eventService.ts

// Helper function to convert API event to legacy format for existing components
const convertApiEventToLegacy = (
    apiEvent: Event,
): LegacyEvent => ({
    id: apiEvent.id,
    title: apiEvent.title,
    description: apiEvent.description,
    date: new Date(apiEvent.startDate),
    startTime: apiEvent.startTime,
    endTime: apiEvent.endTime,
    location: apiEvent.location,
    category: apiEvent.category,
    attendees: apiEvent.capacity || 0,
    status:
        apiEvent.status === "published" ? "scheduled" : "cancelled",
});

// Helper function to convert legacy event to API format
const convertLegacyEventToApi = (
    legacyEvent: Partial<LegacyEvent>,
): Partial<Event> => ({
    title: legacyEvent.title || "",
    description: legacyEvent.description || "",
    startDate:
        legacyEvent.date?.toISOString().split("T")[0] ||
        new Date().toISOString().split("T")[0],
    endDate:
        legacyEvent.date?.toISOString().split("T")[0] ||
        new Date().toISOString().split("T")[0],
    startTime: legacyEvent.startTime || "09:00",
    endTime: legacyEvent.endTime || "17:00",
    location: legacyEvent.location || "",
    category: legacyEvent.category || "",
    capacity: legacyEvent.attendees || 0,
    status:
        legacyEvent.status === "scheduled" ? "published" : "draft",
});

// Keep legacy interface for existing components
export interface LegacyEvent {
    id: string;
    title: string;
    description: string;
    date: Date;
    startTime: string;
    endTime: string;
    location: string;
    category: string;
    attendees: number;
    status: "scheduled" | "ongoing" | "completed" | "cancelled";
}

function EventApp() {
    const { user, loading: authLoading, signOut } = useAuth();
    const [currentView, setCurrentView] = useState<
        "dashboard" | "calendar" | "events" | "create" | "details"
    >("dashboard");
    const [events, setEvents] = useState<LegacyEvent[]>([]);
    const [selectedEvent, setSelectedEvent] =
        useState<LegacyEvent | null>(null);
    const [editingEvent, setEditingEvent] =
        useState<LegacyEvent | null>(null);
    const [loading, setLoading] = useState(true);

    // Load events from API
    const loadEvents = async () => {
        try {
            setLoading(true);
            const apiEvents = await eventService.getAllEvents();
            const legacyEvents = apiEvents.map(
                convertApiEventToLegacy,
            );
            setEvents(legacyEvents);
        } catch (error) {
            console.error("Error loading events:", error);
            toast.error("Không thể tải danh sách sự kiện");
        } finally {
            setLoading(false);
        }
    };

    // Load events when user logs in
    useEffect(() => {
        if (user) {
            loadEvents();
        }
    }, [user]);

    // Show auth form if not logged in
    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div>Đang tải...</div>
            </div>
        );
    }

    if (!user) {
        return <AuthForm onAuthSuccess={loadEvents} />;
    }

    const handleEventSelect = (event: LegacyEvent) => {
        setSelectedEvent(event);
        setCurrentView("details");
    };

    const handleEventEdit = (event: LegacyEvent) => {
        setEditingEvent(event);
        setCurrentView("create");
    };

    const handleEventSave = async (
        eventData: Partial<LegacyEvent>,
    ) => {
        try {
            const apiEventData = convertLegacyEventToApi(eventData);

            if (editingEvent) {
                // Update existing event
                await eventService.updateEvent(
                    editingEvent.id,
                    apiEventData,
                );
                toast.success("Cập nhật sự kiện thành công");
                setEditingEvent(null);
            } else {
                // Create new event
                await eventService.createEvent(
                    apiEventData as Omit<
                        Event,
                        "id" | "createdAt" | "updatedAt"
                    >,
                );
                toast.success("Tạo sự kiện thành công");
            }

            // Reload events
            await loadEvents();
            setCurrentView("events");
        } catch (error) {
            console.error("Error saving event:", error);
            toast.error("Có lỗi xảy ra khi lưu sự kiện");
        }
    };

    const handleEventDelete = async (eventId: string) => {
        try {
            await eventService.deleteEvent(eventId);
            toast.success("Xóa sự kiện thành công");
            await loadEvents();
            setCurrentView("events");
        } catch (error) {
            console.error("Error deleting event:", error);
            toast.error("Có lỗi xảy ra khi xóa sự kiện");
        }
    };

    const handleSignOut = async () => {
        try {
            await signOut();
            toast.success("Đăng xuất thành công");
        } catch (error) {
            console.error("Error signing out:", error);
            toast.error("Có lỗi xảy ra khi đăng xuất");
        }
    };

    const renderContent = () => {
        switch (currentView) {
            case "dashboard":
                // Basic Dashboard View
                return (
                    <div className="space-y-6">
                        <div>
                            <h1 className="text-2xl font-bold">
                                Tổng quan
                            </h1>
                            <p className="text-muted-foreground">
                                Thống kê nhanh các sự kiện của bạn
                            </p>
                        </div>
                        {loading ? (
                            <div>Đang tải dữ liệu...</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            Tổng sự kiện
                                        </CardTitle>
                                        <CalendarDays className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">
                                            {events.length}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Đã lên lịch
                                        </p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            Sự kiện tuần này
                                        </CardTitle>
                                        <List className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">
                                            {
                                                events.filter((event) => {
                                                    const oneWeek = 7 * 24 * 60 * 60 * 1000;
                                                    return (
                                                        event.date.getTime() >=
                                                        Date.now() &&
                                                        event.date.getTime() <=
                                                        Date.now() + oneWeek
                                                    );
                                                }).length
                                            }
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Sắp diễn ra
                                        </p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            Tổng người tham gia
                                        </CardTitle>
                                        <BarChart3 className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">
                                            {events.reduce(
                                                (total, event) => total + event.attendees,
                                                0,
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Đã đăng ký
                                        </p>
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                        <Card>
                            <CardHeader>
                                <CardTitle>Sự kiện gần đây</CardTitle>
                                <CardDescription>
                                    Các sự kiện được lên lịch trong thời gian tới
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {events
                                        .slice(0, 3)
                                        .map((event) => (
                                            <div
                                                key={event.id}
                                                className="flex items-center justify-between p-4 border rounded-lg"
                                            >
                                                <div>
                                                    <h4 className="font-medium">
                                                        {event.title}
                                                    </h4>
                                                    <p className="text-sm text-muted-foreground">
                                                        {event.date.toLocaleDateString(
                                                            "vi-VN",
                                                        )}{" "}
                                                        ({event.startTime} - {event.endTime})
                                                    </p>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    onClick={() =>
                                                        handleEventSelect(event)
                                                    }
                                                >
                                                    Xem chi tiết
                                                </Button>
                                            </div>
                                        ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                );
            case "calendar":
                return (
                    <Calendar
                        events={events}
                        onEventSelect={handleEventSelect}
                        onEventEdit={handleEventEdit}
                    />
                );
            case "events":
                return (
                    <EventList
                        events={events}
                        onEventSelect={handleEventSelect}
                        onEventEdit={handleEventEdit}
                        onEventDelete={handleEventDelete}
                    />
                );
            case "create":
                return (
                    <EventForm
                        event={editingEvent}
                        onSave={handleEventSave}
                        onCancel={() => {
                            setEditingEvent(null);
                            setCurrentView("events");
                        }}
                    />
                );
            case "details":
                return selectedEvent ? (
                    <EventDetails
                        event={selectedEvent}
                        onBack={() => setCurrentView("events")}
                        onEdit={handleEventEdit}
                        onDelete={handleEventDelete}
                    />
                ) : (
                    <div className="text-muted-foreground">
                        Không tìm thấy sự kiện.
                    </div>
                );
            default:
                return <div>Chọn một mục trên thanh bên.</div>;
        }
    };

    return (
        <SidebarProvider>
            <div className="flex min-h-screen bg-gray-50">
                <AppSidebar
                    currentView={currentView}
                    setCurrentView={setCurrentView}
                    onSignOut={handleSignOut}
                />
                <main className="flex-1 flex flex-col md:ml-[250px]">
                    <header className="flex items-center p-4 border-b bg-white/90 backdrop-blur-sm sticky top-0 z-10">
                        <SidebarTrigger />
                        <Separator
                            orientation="vertical"
                            className="mr-2 h-4"
                        />
                        <div className="flex-1 flex items-center justify-between">
                            <div>
                                <h1 className="font-semibold">
                                    Quản lý Sự kiện
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Xin chào,{" "}
                                    {user?.user_metadata?.name || user?.email}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {currentView !== "create" && (
                                    <Button
                                        onClick={() => setCurrentView("create")}
                                        className="gap-2"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Tạo sự kiện
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    onClick={handleSignOut}
                                    className="gap-2"
                                >
                                    <LogOut className="h-4 w-4" />
                                    Đăng xuất
                                </Button>
                            </div>
                        </div>
                    </header>
                    <div className="flex-1 overflow-auto p-6">
                        {renderContent()}
                    </div>
                </main>
            </div>
        </SidebarProvider>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <EventApp />
            <Toaster />
        </AuthProvider>
    );
}