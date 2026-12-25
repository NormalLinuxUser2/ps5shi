#include <cstdio>
#include <cassert>
#include <cerrno>
#include <unistd.h>
#include <fcntl.h>
struct KeyValue {char key[256],value[256];};
struct IniParser {KeyValue pairs[100]; int count=0;};
#define MAX_PAIRS 100
#define MAX_LINE 256
static int calls, failure;
static ssize_t mock_read(int fd, char *dst, size_t) {
    if (++calls==1) {errno=EINTR;return -1;}
    if (calls==failure) {errno=EIO;return -1;}
    return read(fd,dst,5);
}
#define read mock_read
// READER
#undef read
enum overlay_positions {OVERLAY_POS_TOP_LEFT,TR,BL,BR};
struct {overlay_positions overlay_pos;} global_conf;
static int position(const char* overlay_position) {
    // POSITION
    return global_conf.overlay_pos;
}
int main() {
    assert(position(nullptr)==0 && position("")==0 && position("1x")==0);
    assert(position("-1")==0 && position("4")==0 && position("3")==3);
    FILE *fp=fopen("shell.ini","wb"); assert(fp);
    fputs("[Settings]\r\n Foo = a=b \nFoo=second\nLast=ok",fp);
    assert(!fclose(fp));
    IniParser p;
    assert(ini_parser_load(&p,"shell.ini") && p.count==3);
    assert(!strcmp(ini_parser_get(&p,"Settings.Foo",""),"a=b"));
    assert(!strcmp(ini_parser_get(&p,"Settings.Last",""),"ok"));
    assert(!strcmp(ini_parser_get(&p,"missing","fallback"),"fallback"));
    calls=0; failure=8;
    assert(!ini_parser_load(&p,"shell.ini") && p.count==0);
    assert(!ini_parser_get(&p,"Settings.Foo",nullptr));
    assert(!ini_parser_load(&p,nullptr) && p.count==0);
}
