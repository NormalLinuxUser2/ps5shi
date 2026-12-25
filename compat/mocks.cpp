#include <cassert>
#include <cstdio>
#include <stdatomic.h>
#include "ini.h"
#define ETAHEN_CONFIG_PATH "utility.ini"
struct {
    bool FTP, discord_rpc, has_ftp_dev, allow_data, DPI, lite, toolbox_auto_start,
         DPI_v2, klog, disable_toolbox_for_rest, legacy_cmd_server;
} global_conf{};
static int creates, joins, result, sender_app, discordRpcServerThread, startDiscordRpcServer;
static bool error, marker;
static bool if_exists(const char*) { return marker; }
static void etaHEN_log(const char*, ...) {}
static void port_result(const char*, const char*, int, int) {}
static int pthread_create(int*, void*, int, void*) { ++creates; return result; }
static int pthread_join(int, void*) { ++joins; return 0; }
static void reply(int, bool failed) { error=failed; }
// SETTINGS
// JOIN
static void start(int network_status,int user_status) {
    // START
}
static void reload(const char* data) {
    FILE *fp=fopen(ETAHEN_CONFIG_PATH,"wb"); assert(fp);
    fputs(data,fp); assert(!fclose(fp));
    constexpr int BREW_RELOAD_SETTINGS=1;
    switch (BREW_RELOAD_SETTINGS) {
        // REPLY
    }
}
int main() {
    reload(""); assert(error && !global_conf.FTP);
    reload("[Settings]\nFTP=1junk\ndiscord_rpc=1\ntoolbox_auto_start=1");
    assert(!error && !global_conf.FTP && global_conf.discord_rpc && global_conf.toolbox_auto_start);
    reload("[Settings]\ndiscord_rpc=0\ninvalid");
    assert(error && global_conf.discord_rpc);
    start(-1,0); start(0,-1); join_discord_if_started();
    assert(!creates && !joins);
    result=5; start(0,0); join_discord_if_started();
    assert(creates==1 && !joins);
    result=0; start(0,0);
    marker=true;
    reload("[Settings]\ntoolbox_auto_start=1");
    assert(!global_conf.toolbox_auto_start && !global_conf.discord_rpc && !global_conf.FTP);
    join_discord_if_started(); join_discord_if_started();
    start(0,0);
    assert(creates==2 && joins==1);
}
