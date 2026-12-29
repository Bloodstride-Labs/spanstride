#include "spanstride.h"
#include <assert.h>
int main(void) {
    int32_t input[]={0,5,3,7,10,13}, out[6];
    int64_t totals[3];
    assert(ss_scan(input,6,0,out,6,totals,3)==2);
    assert(out[0]==0 && out[1]==7 && totals[0]==10);
    assert(ss_scan(input,6,1,out,6,totals,3)==1);
    assert(out[0]==7 && out[1]==10 && totals[1]==3);
    assert(ss_report(input,6,0,20,totals,3)==1 && totals[1]==10);
    int32_t a[]={0,10}, b[]={3,5,8,12};
    assert(ss_combine(a,2,b,4,1,out,6)==2 && out[3]==8);
    int32_t stops[3], peaks[6];
    int64_t bins[4], summary[5];
    assert(ss_depth(input,6,0,13,stops,3,peaks,6,bins,4,summary,5)==1);
    assert(summary[3]==2 && summary[4]==1);
    assert(peaks[0]==3 && peaks[1]==5 && bins[2]==2);
    return 0;
}
