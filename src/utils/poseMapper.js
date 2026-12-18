/**
 * 将姿态模型返回的视频像素坐标映射到游戏画布坐标。
 * 采用 contain 方式保持比例，并按镜像显示（与摄像头预览一致）。
 */
export function mapPoseToCanvas(pose, canvasWidth, canvasHeight, { mirror = true } = {}) {
  if (!pose || !Array.isArray(pose.keypoints)) {return pose;}

  const videoWidth = pose.videoWidth || canvasWidth;
  const videoHeight = pose.videoHeight || canvasHeight;
  const scale = Math.min(canvasWidth / videoWidth, canvasHeight / videoHeight);
  const offsetX = (canvasWidth - videoWidth * scale) / 2;
  const offsetY = (canvasHeight - videoHeight * scale) / 2;

  const mapPoint = (point) => {
    if (!point) {return null;}
    const x = mirror ? videoWidth - point.x : point.x;
    return {
      ...point,
      x: offsetX + x * scale,
      y: offsetY + point.y * scale
    };
  };

  return {
    ...pose,
    keypoints: pose.keypoints.map(mapPoint)
  };
}
