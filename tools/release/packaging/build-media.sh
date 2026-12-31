#!/usr/bin/env bash
# Run in a new directory containing both unmodified source archives.
# Linux host with GNU make, GCC, nasm and (for Windows) LLVM-MinGW on PATH.
set -euo pipefail
platform=${1:?linux or windows}
case "$platform" in
  linux) cross=(); prefix=; suffix= ;;
  windows) prefix=x86_64-w64-mingw32-; suffix=.exe
    cross=(--enable-cross-compile --target-os=mingw32 --arch=x86_64 --cross-prefix="$prefix" --cc="${prefix}clang" --cxx="${prefix}clang++") ;;
  *) exit 2 ;;
esac
base="$PWD"
echo '9a93b2b7dfdac77ceba5a558a580e74667dd6fede4585b91eefb60f03b72df23  zlib-1.3.1.tar.gz
8155bdaf6640bfcec206d543a152832d1737a225eb64edf7d9e4f912f0f04bac  ffmpeg-8.1.4.tar.xz' | sha256sum -c -
mkdir -p "$platform/tools"
cd "$platform"
tar xf "$base/zlib-1.3.1.tar.gz"
tar xf "$base/ffmpeg-8.1.4.tar.xz"
cd zlib-1.3.1
if [[ "$platform" == windows ]]; then
  make -f win32/Makefile.gcc PREFIX="$prefix" -j4 libz.a
else
  ./configure --static
  make -j4 libz.a
fi
cd ../ffmpeg-8.1.4
./configure "${cross[@]}" --disable-autodetect --disable-debug --disable-doc --disable-network \
  --disable-ffplay --disable-avdevice --disable-shared --enable-static --enable-zlib \
  --extra-cflags=-I../zlib-1.3.1 --extra-ldflags=-L../zlib-1.3.1 \
  --disable-encoders --enable-encoder=mjpeg,png,pcm_s16le,pcm_s24le,pcm_f32le,prores_ks,mpeg4,aac \
  --disable-muxers --enable-muxer=mov,mp4,image2,pcm_s16le,pcm_f32le \
  --disable-demuxers --enable-demuxer=image2pipe,mov,matroska,avi,asf,mpegps,mpegts,flv,ogg,mxf,aac,wav,flac,aiff,mp3 \
  --disable-protocols --enable-protocol=file,pipe \
  --disable-filters --enable-filter=scale,settb,trim,setpts,atrim,asetpts,aresample,aformat,format,anull,null,nullsink,anullsink,transpose,hflip,vflip,rotate,pan
make -j"${JOBS:-8}" ffmpeg"$suffix" ffprobe"$suffix"
cp ffmpeg"$suffix" ffprobe"$suffix" ../tools/
