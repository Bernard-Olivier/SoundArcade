import {
  BoxGeometry,
  BufferGeometry,
  DirectionalLight,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshLambertMaterial,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  Color as ThreeColor,
  Vector3 as ThreeVector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from 'three';
import type { Color } from '../abstractions/color';
import type { IRenderer } from '../abstractions/renderer';
import type { Vector3 } from '../abstractions/vector3';

const SCREEN_WIDTH = 1280;
const SCREEN_HEIGHT = 720;
const MAX_PIXEL_RATIO = 2;
const FONT_FAMILY = 'system-ui, sans-serif';

/** World units visible from the bottom to the top of the screen. */
const VIEW_HEIGHT = 20;
const NEAR_PLANE = 0.01;
const FAR_PLANE = 1000;
const DEFAULT_CAMERA_POSITION = new ThreeVector3(0, 18, -14);
const DEFAULT_CAMERA_TARGET = new ThreeVector3(0, 0, 18);
const LIGHT_POSITION = new ThreeVector3(4, 10, -8);
const SPHERE_SEGMENTS = 24;

/** Reuses scene objects between frames, so immediate-mode drawing does not allocate on the GPU. */
class ObjectPool<T extends Object3D> {
  private readonly objects: T[] = [];
  private usedCount = 0;

  public constructor(
    private readonly scene: Scene,
    private readonly create: () => T,
  ) {}

  public releaseAll(): void {
    for (const object of this.objects) {
      object.visible = false;
    }

    this.usedCount = 0;
  }

  public acquire(): T {
    let object = this.objects[this.usedCount];

    if (object === undefined) {
      object = this.create();
      this.objects.push(object);
      this.scene.add(object);
    }

    this.usedCount++;
    object.visible = true;
    return object;
  }
}

/** Reuses one material per color. */
class MaterialCache<T extends Material> {
  private readonly materials = new Map<string, T>();

  public constructor(private readonly create: (color: ThreeColor) => T) {}

  public get(color: Color): T {
    let material = this.materials.get(color.hex);

    if (material === undefined) {
      material = this.create(toThreeColor(color));
      material.opacity = parseOpacity(color);
      material.transparent = material.opacity < 1;
      this.materials.set(color.hex, material);
    }

    return material;
  }
}

/** Three.js implementation of 3D rendering, with a 2D overlay for text and menus. */
export class ThreeRenderer implements IRenderer {
  private readonly scene = new Scene();
  private readonly camera: OrthographicCamera;
  private readonly webGl: WebGLRenderer | undefined;
  private pixelRatio = 0;
  private readonly boxes: ObjectPool<Mesh<BoxGeometry, Material>>;
  private readonly spheres: ObjectPool<Mesh<SphereGeometry, Material>>;
  private readonly lines: ObjectPool<Line<BufferGeometry, Material>>;
  private readonly surfaceMaterials = new MaterialCache((color) => new MeshLambertMaterial({ color }));
  private readonly lineMaterials = new MaterialCache((color) => new LineBasicMaterial({ color }));

  /**
   * @param sceneCanvas Canvas for the 3D scene.
   * @param overlay Drawing context of a canvas placed on top of the scene canvas.
   */
  public constructor(
    sceneCanvas: HTMLCanvasElement,
    private readonly overlay: CanvasRenderingContext2D,
  ) {
    this.webGl = createWebGlRenderer(sceneCanvas);
    this.updatePixelRatio();

    const halfHeight = VIEW_HEIGHT / 2;
    const halfWidth = (halfHeight * SCREEN_WIDTH) / SCREEN_HEIGHT;
    this.camera = new OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, NEAR_PLANE, FAR_PLANE);
    this.resetCamera();

    const sun = new DirectionalLight('white', 2);
    sun.position.copy(LIGHT_POSITION);
    this.scene.add(new HemisphereLight('white', 'gray', 2), sun);

    const boxGeometry = new BoxGeometry();
    const sphereGeometry = new SphereGeometry(1, SPHERE_SEGMENTS, SPHERE_SEGMENTS);
    this.boxes = new ObjectPool(this.scene, () => new Mesh<BoxGeometry, Material>(boxGeometry));
    this.spheres = new ObjectPool(this.scene, () => new Mesh<SphereGeometry, Material>(sphereGeometry));
    this.lines = new ObjectPool(this.scene, () => {
      const line = new Line<BufferGeometry, Material>(
        new BufferGeometry().setFromPoints([new ThreeVector3(), new ThreeVector3()]),
      );
      // Its end points change every frame, which would leave the cached culling bounds outdated.
      line.frustumCulled = false;
      return line;
    });
  }

  public clear(color: Color): void {
    this.updatePixelRatio();
    this.boxes.releaseAll();
    this.spheres.releaseAll();
    this.lines.releaseAll();
    this.scene.background = toThreeColor(color);
    this.overlay.clearRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  }

  public present(): void {
    this.webGl?.render(this.scene, this.camera);
  }

  public drawBox(center: Vector3, size: Vector3, color: Color): void {
    const box = this.boxes.acquire();
    box.position.copy(center);
    box.scale.copy(size);
    box.material = this.surfaceMaterials.get(color);
  }

  public drawSphere(center: Vector3, radius: number, color: Color): void {
    const sphere = this.spheres.acquire();
    sphere.position.copy(center);
    sphere.scale.setScalar(radius);
    sphere.material = this.surfaceMaterials.get(color);
  }

  public drawLine(start: Vector3, end: Vector3, color: Color): void {
    const line = this.lines.acquire();
    const points = line.geometry.getAttribute('position');
    points.setXYZ(0, start.x, start.y, start.z);
    points.setXYZ(1, end.x, end.y, end.z);
    points.needsUpdate = true;
    line.material = this.lineMaterials.get(color);
  }

  public drawScreenText(x: number, y: number, text: string, fontSize: number, color: Color): void {
    this.drawOverlayText(x, y, text, fontSize, color, 'left', 'top');
  }

  public drawScreenTextCentered(x: number, y: number, text: string, fontSize: number, color: Color): void {
    this.drawOverlayText(x, y, text, fontSize, color, 'center', 'middle');
  }

  public drawScreenBox(x: number, y: number, width: number, height: number, color: Color): void {
    this.overlay.fillStyle = color.hex;
    this.overlay.fillRect(x - width / 2, y - height / 2, width, height);
  }

  public getScreenWidth(): number {
    return SCREEN_WIDTH;
  }

  public setCameraTarget(focusPosition: Vector3): void {
    this.camera.position.copy(DEFAULT_CAMERA_POSITION).setZ(DEFAULT_CAMERA_POSITION.z + focusPosition.z);
    this.camera.lookAt(DEFAULT_CAMERA_TARGET.x, DEFAULT_CAMERA_TARGET.y, DEFAULT_CAMERA_TARGET.z + focusPosition.z);
  }

  public resetCamera(): void {
    this.camera.position.copy(DEFAULT_CAMERA_POSITION);
    this.camera.lookAt(DEFAULT_CAMERA_TARGET);
  }

  /** Keeps text and shapes sharp when the player zooms the page or moves it to another display. */
  private updatePixelRatio(): void {
    const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);

    if (pixelRatio === this.pixelRatio) {
      return;
    }

    this.pixelRatio = pixelRatio;
    this.webGl?.setPixelRatio(pixelRatio);
    this.webGl?.setSize(SCREEN_WIDTH, SCREEN_HEIGHT, false);
    // Resizing a canvas also resets its transform.
    this.overlay.canvas.width = SCREEN_WIDTH * pixelRatio;
    this.overlay.canvas.height = SCREEN_HEIGHT * pixelRatio;
    this.overlay.scale(pixelRatio, pixelRatio);
  }

  private drawOverlayText(
    x: number,
    y: number,
    text: string,
    fontSize: number,
    color: Color,
    align: CanvasTextAlign,
    baseline: CanvasTextBaseline,
  ): void {
    this.overlay.font = `${fontSize}px ${FONT_FAMILY}`;
    this.overlay.textAlign = align;
    this.overlay.textBaseline = baseline;
    this.overlay.fillStyle = color.hex;
    this.overlay.fillText(text, x, y);
  }
}

/** Creates the WebGL renderer, or nothing when WebGL is unavailable: the game is fully playable without visuals. */
function createWebGlRenderer(canvas: HTMLCanvasElement): WebGLRenderer | undefined {
  try {
    return new WebGLRenderer({ canvas, antialias: true });
  } catch (error) {
    console.warn('3D graphics are unavailable; continuing without them.', error);
    return undefined;
  }
}

/** Drops the alpha digits, which Three.js colors do not support. */
function toThreeColor(color: Color): ThreeColor {
  return new ThreeColor(color.hex.slice(0, 7));
}

function parseOpacity(color: Color): number {
  return color.hex.length > 7 ? Number.parseInt(color.hex.slice(7), 16) / 255 : 1;
}
