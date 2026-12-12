import {Config} from '@remotion/cli/config';
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setConcurrency(2);
Config.setCodec('h264');
Config.setCrf(20);
Config.setX264Preset('veryfast');
