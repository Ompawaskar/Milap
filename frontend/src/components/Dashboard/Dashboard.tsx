import { AppSidebar } from "@/components/app-sidebar"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Users, CheckCircle, MapPin, Calendar, User } from 'lucide-react'
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/clerk-react"

// Sample data for the chart
const chartData = [
  { month: 'Jan', reports: 12 },
  { month: 'Feb', reports: 19 },
  { month: 'Mar', reports: 15 },
  { month: 'Apr', reports: 22 },
  { month: 'May', reports: 28 },
  { month: 'Jun', reports: 18 },
  { month: 'Jul', reports: 25 },
  { month: 'Aug', reports: 31 },
  { month: 'Sep', reports: 24 },
  { month: 'Oct', reports: 35 },
  { month: 'Nov', reports: 29 },
  { month: 'Dec', reports: 33 }
]

// Sample data for recent missing persons
const recentMissingPersons = [
  { name: "Rajesh Kumar", date: "2024-12-15", status: "Active" },
  { name: "Priya Sharma", date: "2024-12-14", status: "Active" },
  { name: "Amit Patel", date: "2024-12-12", status: "Under Investigation" },
  { name: "Sunita Devi", date: "2024-12-10", status: "Active" },
  { name: "Ravi Singh", date: "2024-12-08", status: "Under Investigation" },
  { name: "Meera Gupta", date: "2024-12-06", status: "Active" }
]

export default function Dashboard() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <h1 className="text-xl font-semibold">Missing Persons Dashboard</h1>
          </div>
          <div className="ml-auto flex items-center gap-2 pr-4">
              <SignedOut>
              <SignInButton />
            </SignedOut>
            <SignedIn>
              <UserButton />
            </SignedIn>
            </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          {/* Stats Cards */}
          <div className="grid auto-rows-min gap-4 md:grid-cols-3">
            <Card className="border-l-4 border-l-red-500 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Missing Persons
                </CardTitle>
                <Users className="h-5 w-5 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">1,247</div>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="text-red-500">+12%</span> from last month
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-green-500 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Children Missing
                </CardTitle>
                <CheckCircle className="h-5 w-5 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">892</div>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="text-green-500">+8%</span> resolution rate
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-blue-500 hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  High Alert District
                </CardTitle>
                <MapPin className="h-5 w-5 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">Central Mumbai</div>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="text-blue-500">156</span> active cases
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Area */}
          <div className="grid gap-4 md:grid-cols-3 min-h-[500px]">
            {/* Chart Section */}
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Missing Persons Over Time
                </CardTitle>
                <CardDescription>
                  Monthly trend of missing person reports in 2024
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="month" 
                      className="text-muted-foreground"
                      fontSize={12}
                    />
                    <YAxis 
                      className="text-muted-foreground"
                      fontSize={12}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="reports" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: 'hsl(var(--primary))', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Recent Missing Persons Table */}
            <Card className="md:col-span-1 flex flex-col">
              <CardHeader className="flex-shrink-0">
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Recent Cases
                </CardTitle>
                <CardDescription>
                  Latest missing person reports in your district
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="flex-1 overflow-y-auto max-h-80 space-y-3 pr-2">
                  {recentMissingPersons.map((person, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{person.name}</p>
                        <p className="text-xs text-muted-foreground">{person.date}</p>
                      </div>
                      <Badge 
                        variant={person.status === "Active" ? "destructive" : "secondary"}
                        className="text-xs"
                      >
                        {person.status}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div className="pt-2 flex-shrink-0">
                  <button className="w-full text-sm text-primary hover:underline">
                    View all cases →
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}