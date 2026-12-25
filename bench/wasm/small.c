#define E(n) __attribute__((export_name(#n)))
typedef unsigned long long u64; typedef unsigned u32;
__attribute__((import_module("env"),import_name("twice"))) int twice(int);
static int add(int a,int b){return a+b;} static int sub(int a,int b){return a-b;} static int mul(int a,int b){return twice(a)*b;}
static int (*volatile ops[3])(int,int)={add,sub,mul}; static unsigned char room[600]; static int count;
E(op) int op(int k,int a,int b){count++;return ops[k](a,b);}
E(times) int times(void){return count;}
E(fib) int fib(int n){return n<2?n:fib(n-1)+fib(n-2);}
E(mix) u64 mix(u64 x,int n){while(n-->0){x^=x<<13;x^=x>>7;x^=x<<17;x=x*6364136223846793005ull+(x%97)+((long long)x/13);}return x;}
E(root) double root(double x){double r=x;for(int i=0;i<30;i++)r=(r+x/r)*0.5;return __builtin_floor(r*1000)/1000+__builtin_fabs(-0.5)+(double)(float)__builtin_sqrt(x);}
E(text) u32 text(int n){__builtin_memset(room,n,300);__builtin_memcpy(room+300,room,300);for(int i=0;i<600;i++)room[i]+=i;u32 h=2166136261u;for(int i=0;i<600;i++)h=(h^room[i])*16777619u;return h;}
E(pick) int pick(int k){switch(k){case 0:return 7;case 1:return 11;case 2:return 5;case 3:return 90;case 4:return 2;default:return -1;}}
E(cut) int cut(double x){return (int)x;}
E(split) int split(int a,int b){return a/b;}
E(deep) int deep(int n){return n==0?0:1+deep(n-1)+(int)(room[n&511]&0);}
