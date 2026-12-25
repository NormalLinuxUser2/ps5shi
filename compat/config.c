#include <stddef.h>
#include "ini.h"

_Static_assert(sizeof(KeyValue) == 512, "KeyValue layout");
_Static_assert(offsetof(IniParser, count) == 51200, "IniParser count");
_Static_assert(sizeof(IniParser) == 51204, "IniParser layout");
_Static_assert(sizeof(void *) == 8, "64-bit pointers required");

int read_config(IniParser *parser, const char *path) {
    return ini_parser_load(parser, path);
}
const char *read_setting(IniParser *parser, const char *key) {
    return ini_parser_get(parser, key, NULL);
}
