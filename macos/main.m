#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface BotanicaApp : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler>
@property(strong) NSWindow *window;
@property(strong) WKWebView *webView;
@property(strong) NSSound *tap;
@property BOOL soundAllowed;
@end

@implementation BotanicaApp
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.mainFrame || ![message.body isKindOfClass:NSString.class]) return;
    NSString *action = message.body;
    if ([action isEqualToString:@"click"] && self.soundAllowed && NSApp.active) {
        [self.tap stop];
        [self.tap play];
    } else if ([action isEqualToString:@"effectsOn"]) {
        self.soundAllowed = YES;
        [NSUserDefaults.standardUserDefaults setBool:NO forKey:@"BotanicaClickOff"];
    } else if ([action isEqualToString:@"effectsOff"]) {
        self.soundAllowed = NO;
        [NSUserDefaults.standardUserDefaults setBool:YES forKey:@"BotanicaClickOff"];
    }
}

- (WKWebViewConfiguration *)webConfiguration {
    self.soundAllowed = ![NSUserDefaults.standardUserDefaults boolForKey:@"BotanicaClickOff"];
    self.tap = [NSSound soundNamed:@"Pop"];
    self.tap.volume = 0.25;
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    [config.userContentController addScriptMessageHandler:self name:@"botanicaAudio"];
    return config;
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    NSMenu *bar = [NSMenu new];
    NSMenuItem *item = [bar addItemWithTitle:@"" action:nil keyEquivalent:@""];
    NSMenu *menu = [[NSMenu alloc] initWithTitle:@"Botanica Find"];
    [menu addItemWithTitle:@"Botanica Find 정보" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [menu addItem:[NSMenuItem separatorItem]];
    [menu addItemWithTitle:@"가리기" action:@selector(hide:) keyEquivalent:@"h"];
    [menu addItemWithTitle:@"Botanica Find 종료" action:@selector(terminate:) keyEquivalent:@"q"];
    item.submenu = menu;

    NSMenu *view = [[NSMenu alloc] initWithTitle:@"보기"];
    [bar addItemWithTitle:@"보기" action:nil keyEquivalent:@""].submenu = view;
    [view addItemWithTitle:@"최소화" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [view addItemWithTitle:@"창 닫기" action:@selector(performClose:) keyEquivalent:@"w"];
    NSMenuItem *full = [view addItemWithTitle:@"전체 화면 전환" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
    full.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagControl;
    NSApp.mainMenu = bar;

    NSRect screen = NSScreen.mainScreen.visibleFrame;
    NSRect rect = NSMakeRect(0, 0, MIN(1360, screen.size.width * 0.92), MIN(880, screen.size.height * 0.90));
    self.window = [[NSWindow alloc]
        initWithContentRect:rect
                  styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
                            NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable
                    backing:NSBackingStoreBuffered
                      defer:NO];
    self.window.title = @"Botanica Find · 비밀의 온실";
    self.window.appearance = [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    self.window.backgroundColor = [NSColor colorWithRed:0.027 green:0.098 blue:0.075 alpha:1.0];
    self.window.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary;
    self.window.contentMinSize = NSMakeSize(760, 560);
    self.window.releasedWhenClosed = NO;

    self.webView = [[WKWebView alloc] initWithFrame:rect configuration:[self webConfiguration]];
    self.webView.navigationDelegate = self;
    self.window.contentView = self.webView;
    [self.window center];
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];

    NSURL *file = [NSBundle.mainBundle URLForResource:@"BotanicaFind" withExtension:@"html"];
    [self.webView loadFileURL:file allowingReadAccessToURL:file];
}

- (void)webView:(WKWebView *)web decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))decision {
    NSURL *file = [NSBundle.mainBundle URLForResource:@"BotanicaFind" withExtension:@"html"];
    decision([action.request.URL isEqual:file] ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view {
    [view reload];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {
    return YES;
}
@end

int main(void) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        __attribute__((objc_precise_lifetime)) BotanicaApp *delegate = [BotanicaApp new];
        app.delegate = delegate;
        [app run];
    }
    return 0;
}
