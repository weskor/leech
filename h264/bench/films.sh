# The films of the tests, read by tests.sh.
make intra_baseline testsrc 64x48 2 -profile:v baseline -g 1
make intra_main testsrc2 64x48 2 -profile:v main -g 1 -crf 30
make intra_cavlc_8x8 testsrc2 64x48 2 -profile:v high -coder 0 -g 1 -crf 28 -x264-params cqm=jvt
make intra_high testsrc2 50x34 2 -profile:v high -g 1 -crf 28 -x264-params cqm=jvt:slices=2
make intra_constrained testsrc2 48x48 2 -profile:v main -g 1 -crf 30 -x264-params constrained-intra=1:deblock=-2,3
make inter_p testsrc2 64x48 8 -profile:v baseline -crf 30
make inter_cabac testsrc2 64x48 8 -profile:v main -crf 30 -bf 0
make inter_direct testsrc2 96x48 10 -profile:v high -crf 30 -x264-params bframes=3:direct=spatial:partitions=all:ref=4
make inter_temporal testsrc2 96x48 10 -profile:v high -coder 0 -crf 30 -x264-params bframes=3:direct=temporal:partitions=all:slices=2:b-pyramid=normal
make inter_fade testsrc2 64x48 12 -vf fade=out:0:11 -profile:v high -crf 30 -x264-params weightp=2:ref=3
make inter_weightb testsrc2 64x48 12 -vf fade=in:0:11 -profile:v main -crf 30 -x264-params bframes=3:weightb=1
make gray testsrc2 64x48 4 -vf format=gray -pix_fmt gray -crf 30
make fragments testsrc2 64x48 6 -crf 32 -movflags frag_keyframe+empty_moov -g 3
refuse interlaced -flags +ilme+ildct -profile:v high
refuse full_chroma -pix_fmt yuv444p
refuse half_chroma -pix_fmt yuv422p
refuse deep -pix_fmt yuv420p10le
