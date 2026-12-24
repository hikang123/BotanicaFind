//go:build windows

package main

import (
	"os/exec"
	"path/filepath"

	"github.com/jchv/go-webview2"
)

func main() {
	appDir := appDataDir()
	url, err := startLocalServer(appDir)
	if err != nil {
		return
	}

	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  filepath.Join(appDir, "WebView2"),
		WindowOptions: webview2.WindowOptions{
			Title:  "Botanica Find · 비밀의 온실",
			Width:  1360,
			Height: 880,
			Center: true,
		},
	})
	if w == nil {
		_ = exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
		select {}
	}
	defer w.Destroy()
	applyWindowTheme(w.Window(), "Botanica Find · 비밀의 온실", true, 0x001d240c, 0x00f6faf3)
	w.SetSize(1360, 880, webview2.HintNone)
	w.Navigate(url)
	w.Run()
}
