import { useWhatsAppStatus, useLogout } from "@/hooks/use-whatsapp";
import { motion, AnimatePresence } from "framer-motion";
import { Smartphone, CheckCircle2, RefreshCw, LogOut, Wifi, WifiOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Connect() {
  const { data: status, isLoading } = useWhatsAppStatus();
  const logout = useLogout();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
          WhatsApp Connection
        </h1>
        <p className="text-muted-foreground mt-1 text-lg">
          Connect your WhatsApp account to start scanning messages.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {status?.status === "connected" ? (
          <motion.div
            key="connected"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-card rounded-3xl border border-card-border p-8 space-y-6"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">Connected</h2>
                <p className="text-muted-foreground text-sm">Your WhatsApp is linked and active</p>
              </div>
            </div>

            <div className="bg-secondary/50 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                </span>
                <span className="font-medium text-foreground">Active</span>
              </div>
              {status.name && (
                <div className="flex gap-2 text-sm">
                  <span className="text-muted-foreground">Name:</span>
                  <span className="font-medium">{status.name}</span>
                </div>
              )}
              {status.phoneNumber && (
                <div className="flex gap-2 text-sm">
                  <span className="text-muted-foreground">Phone:</span>
                  <span className="font-medium font-mono">{status.phoneNumber}</span>
                </div>
              )}
            </div>

            <div className="pt-2">
              <Button
                variant="outline"
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="text-destructive border-destructive/30"
                data-testid="button-logout"
              >
                {logout.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <LogOut className="w-4 h-4 mr-2" />
                )}
                Disconnect Account
              </Button>
            </div>
          </motion.div>
        ) : status?.status === "qr_ready" ? (
          <motion.div
            key="qr"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-card rounded-3xl border border-card-border p-8 space-y-6"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center">
                <Smartphone className="w-7 h-7 text-amber-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Scan QR Code</h2>
                <p className="text-muted-foreground text-sm">Open WhatsApp on your phone to connect</p>
              </div>
            </div>

            <div className="flex justify-center">
              {status.qr ? (
                <div className="p-4 bg-white rounded-2xl border border-border shadow-sm inline-block">
                  <img
                    src={status.qr}
                    alt="WhatsApp QR Code"
                    className="w-64 h-64"
                    data-testid="img-qr-code"
                  />
                </div>
              ) : (
                <div className="w-64 h-64 bg-secondary rounded-2xl flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="bg-secondary/50 rounded-2xl p-5 space-y-3">
              <p className="font-semibold text-sm text-foreground">How to scan:</p>
              <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
                <li>Open WhatsApp on your phone</li>
                <li>Tap Menu (⋮) → Linked Devices</li>
                <li>Tap "Link a Device"</li>
                <li>Point your camera at the QR code above</li>
              </ol>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="disconnected"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-card rounded-3xl border border-card-border p-8 space-y-6"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center">
                {status?.status === "connecting" ? (
                  <Loader2 className="w-7 h-7 animate-spin text-muted-foreground" />
                ) : (
                  <WifiOff className="w-7 h-7 text-muted-foreground" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold">
                  {status?.status === "connecting" ? "Connecting..." : "Not Connected"}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {status?.status === "connecting"
                    ? "Setting up connection, please wait..."
                    : "WhatsApp is not connected yet"}
                </p>
              </div>
            </div>

            <p className="text-muted-foreground text-sm leading-relaxed">
              The server is initializing the WhatsApp connection. A QR code will appear here shortly — scan it with your phone to link your account. This page refreshes automatically.
            </p>

            <div className="flex items-center gap-2 text-primary text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Waiting for QR code...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
