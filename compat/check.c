// Read-only Windows INI diagnostic. Never starts services or writes settings.
#include <stdio.h>
#include "ini.h"

int main(int argc, char **argv) {
    if (argc != 2) {
        fprintf(stderr, "Usage: config-check.exe PATH_TO_INI\n");
        return 2;
    }
    IniParser parser;
    if (!ini_parser_load(&parser, argv[1]) || !parser.count) {
        fprintf(stderr, "Unreadable, empty, malformed or oversized configuration.\n");
        return 1;
    }
    const char *keys[] = {"FTP", "discord_rpc", "Klog", "DPI", "DPI_v2",
        "toolbox_auto_start", "LiteMode", "Allow_data_in_sandbox",
        "ALLOW_FTP_DEV_ACCESS", "disable_toolbox_auto_start_for_rest_mode",
        "legacy_cmd_server", "overlay_ram", "overlay_cpu", "overlay_gpu",
        "overlay_ip", "overlay_fps", "Overlay_pos"};
    int errors = 0, known = 0;
    for (size_t i = 0; i < sizeof(keys)/sizeof(keys[0]); ++i) {
        char full[MAX_LINE];
        snprintf(full, sizeof(full), "Settings.%s", keys[i]);
        const char *value = ini_parser_get(&parser, full, NULL);
        if (!value) continue;
        ++known;
        char max = !strcmp(keys[i], "Overlay_pos") ? '3' : '1';
        if (*value < '0' || *value > max || value[1]) {
            fprintf(stderr, "Invalid setting %s (expected one digit 0-%c)\n", keys[i], max);
            ++errors;
        }
    }
    for (int i=0; i<parser.count; ++i) {
        for (int j=0; j<i; ++j) {
            if (!strcmp(parser.pairs[i].key, parser.pairs[j].key)) {
                fprintf(stderr, "Duplicate setting at entry %d. First value wins.\n", i+1);
                ++errors;
                break;
            }
        }
    }
    if (!known) {
        fprintf(stderr, "No recognized Settings entries.\n");
        ++errors;
    }
    printf("Entries %d | Checked settings %d | Issues %d\n", parser.count, known, errors);
    return errors ? 1 : 0;
}
