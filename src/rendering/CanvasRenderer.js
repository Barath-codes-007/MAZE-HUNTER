import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DIR,
  DIR_VECTOR,
  GAME_MODE,
  GAME_STATE,
  GHOST_MODE,
  GRID_COLS,
  PLAYFIELD_BOTTOM_ROW,
  PLAYFIELD_TOP_ROW,
  TILE,
  TILE_PX,
} from '../core/constants.js';

export class CanvasRenderer {
  constructor(canvas, particleSystem) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = particleSystem;
    this.clock = 0;
    this.setupResolution();
  }

  setupResolution() {
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
  }

  render(engine, dt = 1 / 60) {
    this.clock += dt;
    const ctx = this.ctx;

    // 1. Deep navy backdrop
    ctx.fillStyle = '#050918';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle background tactical micro-grid
    this._drawSubtleGrid(ctx);

    if (engine.state === GAME_STATE.INTERMISSION) {
      this._drawHUD(ctx, engine);
      this._drawIntermission(ctx, engine);
      return;
    }

    // 2. Maze walls, ghost door, pellets & energizers
    const isFlashLevel =
      engine.state === GAME_STATE.LEVEL_CLEAR &&
      Math.floor(this.clock * 8) % 2 === 0;
    this._drawMaze(ctx, engine.maze, isFlashLevel);

    // 3. Bonus fruit/symbol
    if (engine.bonusState.active && engine.bonusState.item) {
      this._drawBonusItem(
        ctx,
        engine.bonusState.x * TILE_PX,
        engine.bonusState.y * TILE_PX,
        engine.bonusState.item,
        1
      );
    }

    // 4. Optional Ghost AI Target Overlay
    if (engine.settings?.showTargetOverlay && engine.state === GAME_STATE.PLAYING) {
      this._drawTargetOverlay(ctx, engine);
    }

    // 5. Player
    if (engine.state !== GAME_STATE.GAME_OVER && engine.state !== GAME_STATE.VICTORY) {
      if (engine.state === GAME_STATE.DYING) {
        this._drawPlayerDeath(ctx, engine.player);
      } else if (engine.state !== GAME_STATE.GHOST_EATEN_PAUSE) {
        this._drawPlayer(ctx, engine.player);
      }
    }

    // 6. Ghosts (hidden during dying or level clear)
    if (
      engine.state !== GAME_STATE.DYING &&
      engine.state !== GAME_STATE.LEVEL_CLEAR &&
      engine.state !== GAME_STATE.GAME_OVER &&
      engine.state !== GAME_STATE.VICTORY
    ) {
      for (const ghost of engine.ghosts) {
        this._drawGhost(ctx, ghost, engine.state === GAME_STATE.GHOST_EATEN_PAUSE);
      }
    }

    // 7. Particles & Floating Score Popups
    this._drawParticles(ctx);
    this._drawPopups(ctx, engine.scoring.popups);

    // 8. Top & Bottom Arcade HUD
    this._drawHUD(ctx, engine);

    // 9. Ready Banner
    if (engine.state === GAME_STATE.READY) {
      this._drawBanner(ctx, 'READY!', '#ffd82b', 20.5);
    }
  }

  _drawSubtleGrid(ctx) {
    ctx.strokeStyle = 'rgba(30, 107, 255, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_WIDTH; x += TILE_PX) {
      ctx.moveTo(x, PLAYFIELD_TOP_ROW * TILE_PX);
      ctx.lineTo(x, (PLAYFIELD_BOTTOM_ROW + 1) * TILE_PX);
    }
    for (let y = PLAYFIELD_TOP_ROW * TILE_PX; y <= (PLAYFIELD_BOTTOM_ROW + 1) * TILE_PX; y += TILE_PX) {
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
    }
    ctx.stroke();
  }

  _drawMaze(ctx, maze, flashWhite) {
    const wallColor = flashWhite ? '#e2f1ff' : maze.wallColor;
    const glowColor = flashWhite ? 'rgba(255,255,255,0.85)' : maze.wallGlow;

    ctx.save();
    ctx.strokeStyle = wallColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let y = PLAYFIELD_TOP_ROW; y <= PLAYFIELD_BOTTOM_ROW; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const ch = maze.grid[y][x];
        const px = x * TILE_PX;
        const py = y * TILE_PX;
        const cx = px + TILE_PX / 2;
        const cy = py + TILE_PX / 2;

        if (ch === TILE.WALL) {
          const up = maze.getTile(x, y - 1) === TILE.WALL;
          const down = maze.getTile(x, y + 1) === TILE.WALL;
          const left = x > 0 && maze.getTile(x - 1, y) === TILE.WALL;
          const right = x < GRID_COLS - 1 && maze.getTile(x + 1, y) === TILE.WALL;

          // Outer glow stroke
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 8;
          ctx.strokeStyle = wallColor;
          ctx.lineWidth = 5;
          ctx.beginPath();
          if (up) { ctx.moveTo(cx, cy); ctx.lineTo(cx, py); }
          if (down) { ctx.moveTo(cx, cy); ctx.lineTo(cx, py + TILE_PX); }
          if (left) { ctx.moveTo(cx, cy); ctx.lineTo(px, cy); }
          if (right) { ctx.moveTo(cx, cy); ctx.lineTo(px + TILE_PX, cy); }
          if (!up && !down && !left && !right) {
            ctx.arc(cx, cy, 4, 0, Math.PI * 2);
          }
          ctx.stroke();

          // Crisp inner core line for dual-rail neon arcade look
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#071436';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (ch === TILE.GHOST_DOOR) {
          ctx.shadowBlur = 6;
          ctx.shadowColor = '#ff8ad8';
          ctx.fillStyle = '#ff8ad8';
          ctx.fillRect(px, cy - 2, TILE_PX, 4);
          ctx.shadowBlur = 0;
        } else if (ch === TILE.PELLET) {
          ctx.shadowBlur = 6;
          ctx.shadowColor = 'rgba(255, 224, 130, 0.75)';
          ctx.fillStyle = '#ffe8a3';
          ctx.beginPath();
          ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        } else if (ch === TILE.ENERGIZER) {
          const pulse = 5.4 + Math.sin(this.clock * 8) * 1.4;
          ctx.shadowBlur = 12;
          ctx.shadowColor = '#ffffff';
          ctx.fillStyle = '#fff8dc';
          ctx.beginPath();
          ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }
    ctx.restore();
  }

  _drawPlayer(ctx, player) {
    const px = player.x * TILE_PX;
    const py = player.y * TILE_PX;
    const radius = TILE_PX * 0.44;

    ctx.save();
    ctx.translate(px, py);

    // Invulnerability ring after respawn
    if (player.invulnerableTimer > 0) {
      const alpha = 0.35 + 0.4 * Math.sin(this.clock * 18);
      ctx.strokeStyle = `rgba(35, 230, 255, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    let angle = 0;
    if (player.facing === DIR.LEFT) angle = Math.PI;
    else if (player.facing === DIR.UP) angle = -Math.PI / 2;
    else if (player.facing === DIR.DOWN) angle = Math.PI / 2;

    ctx.rotate(angle);

    const mouthOpen = player.isMoving
      ? 0.08 + Math.abs(Math.sin(player.mouthPhase)) * 0.58
      : 0.32;

    ctx.shadowColor = 'rgba(255, 216, 43, 0.7)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffd82b';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, mouthOpen, Math.PI * 2 - mouthOpen);
    ctx.closePath();
    ctx.fill();

    // Subtle crisp eye pixel
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#050918';
    ctx.beginPath();
    ctx.arc(2, -radius * 0.46, 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawPlayerDeath(ctx, player) {
    const px = player.x * TILE_PX;
    const py = player.y * TILE_PX;
    const radius = TILE_PX * 0.44;
    const p = player.deathProgress;

    ctx.save();
    ctx.translate(px, py);

    if (p < 0.85) {
      const open = 0.25 + (p / 0.85) * (Math.PI - 0.25);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#ffd82b';
      ctx.shadowColor = 'rgba(255, 216, 43, 0.7)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius * (1 - p * 0.15), open, Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();
    } else {
      // Final starburst pop
      const sp = (p - 0.85) / 0.15;
      ctx.strokeStyle = '#ffd82b';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
        ctx.lineTo(Math.cos(a) * (4 + sp * 10), Math.sin(a) * (4 + sp * 10));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawGhost(ctx, ghost, isFreezePause) {
    // Hide the newly eaten ghost briefly during score popup pause
    if (isFreezePause && ghost.mode === GHOST_MODE.EATEN) return;

    const px = ghost.x * TILE_PX;
    const py = ghost.y * TILE_PX;
    const r = TILE_PX * 0.44;
    const isFright =
      ghost.mode === GHOST_MODE.FRIGHTENED ||
      (ghost.isInsideHouseState() && ghost.frightenedVisual);
    const isEyesOnly =
      ghost.mode === GHOST_MODE.EATEN || ghost.mode === GHOST_MODE.ENTERING_HOUSE;

    ctx.save();
    ctx.translate(px, py);

    if (!isEyesOnly) {
      let bodyColor = ghost.color;
      let glow = ghost.glow;
      if (isFright) {
        if (ghost.frightenedFlashing) {
          bodyColor = '#f1f5f9';
          glow = 'rgba(255,255,255,0.65)';
        } else {
          bodyColor = '#2148ff';
          glow = 'rgba(33, 72, 255, 0.75)';
        }
      }

      ctx.shadowColor = glow;
      ctx.shadowBlur = 9;
      ctx.fillStyle = bodyColor;

      // Dome + wavy skirt
      const wave = Math.sin(ghost.animPhase) > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.arc(0, -1, r, Math.PI, 0, false);
      ctx.lineTo(r, r);
      ctx.lineTo(r * 0.5, r - 3 * (wave > 0 ? 1 : 0));
      ctx.lineTo(0, r - (wave < 0 ? 3 : 0));
      ctx.lineTo(-r * 0.5, r - 3 * (wave > 0 ? 1 : 0));
      ctx.lineTo(-r, r);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      if (isFright) {
        const faceColor = ghost.frightenedFlashing ? '#ff2a4b' : '#ffd8a8';
        ctx.fillStyle = faceColor;
        ctx.fillRect(-4, -3, 2.5, 2.5);
        ctx.fillRect(1.5, -3, 2.5, 2.5);
        // Zigzag mouth
        ctx.strokeStyle = faceColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-5, 3);
        ctx.lineTo(-2.5, 1);
        ctx.lineTo(0, 3);
        ctx.lineTo(2.5, 1);
        ctx.lineTo(5, 3);
        ctx.stroke();
        ctx.restore();
        return;
      }
    }

    // Eyes + directional pupils
    const vec = DIR_VECTOR[ghost.dir] || { dx: 0, dy: 0 };
    const eyeOffsetX = vec.dx * 1.6;
    const eyeOffsetY = vec.dy * 1.6;

    for (const ex of [-3.4, 3.4]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -2, 2.8, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1133aa';
      ctx.beginPath();
      ctx.arc(ex + eyeOffsetX, -2 + eyeOffsetY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawTargetOverlay(ctx, engine) {
    ctx.save();
    for (const ghost of engine.ghosts) {
      if (ghost.mode !== GHOST_MODE.CHASE && ghost.mode !== GHOST_MODE.SCATTER) continue;
      const tx = (ghost.targetTile.x + 0.5) * TILE_PX;
      const ty = (ghost.targetTile.y + 0.5) * TILE_PX;
      const gx = ghost.x * TILE_PX;
      const gy = ghost.y * TILE_PX;

      ctx.strokeStyle = ghost.color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.globalAlpha = 0.85;
      ctx.strokeRect(tx - 5, ty - 5, 10, 10);
    }
    ctx.restore();
  }

  _drawBonusItem(ctx, px, py, item, scale = 1) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(scale, scale);
    ctx.shadowColor = item.color;
    ctx.shadowBlur = 8;

    if (item.id === 'cherry') {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(-3.5, 3, 3.8, 0, Math.PI * 2);
      ctx.arc(3.5, 4, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = item.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.quadraticCurveTo(0, -7, 3, -6);
      ctx.lineTo(3.5, 1);
      ctx.stroke();
    } else if (item.id === 'key') {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
      ctx.moveTo(0, -0.5);
      ctx.lineTo(0, 7);
      ctx.moveTo(0, 4);
      ctx.lineTo(3.5, 4);
      ctx.moveTo(0, 6.5);
      ctx.lineTo(3.5, 6.5);
      ctx.stroke();
    } else if (item.id === 'starship') {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(7, 5);
      ctx.lineTo(0, 2);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = item.accent;
      ctx.fillRect(-1.5, -2, 3, 4);
    } else {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(0, 1, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = item.accent;
      ctx.beginPath();
      ctx.arc(-2, -3, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParticles(ctx) {
    for (const p of this.particles.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(p.x * TILE_PX - p.size / 2, p.y * TILE_PX - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  _drawPopups(ctx, popups) {
    ctx.save();
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of popups) {
      ctx.globalAlpha = Math.min(1, pop.timer * 1.4);
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#0284c7';
      ctx.shadowBlur = 6;
      ctx.fillText(pop.text, pop.x * TILE_PX, pop.y * TILE_PX);
    }
    ctx.restore();
  }

  _drawHUD(ctx, engine) {
    ctx.save();
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textBaseline = 'top';

    // Top HUD (Rows 0..2)
    ctx.fillStyle = '#93c5fd';
    ctx.textAlign = 'left';
    ctx.fillText('1UP', 18, 8);

    ctx.textAlign = 'center';
    ctx.fillText('HIGH SCORE', CANVAS_WIDTH / 2, 8);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`LVL ${engine.level}`, CANVAS_WIDTH - 18, 8);

    // Numeric Values
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(`${engine.scoring.score}`.padStart(6, '0'), 18, 28);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd82b';
    ctx.fillText(`${engine.scoring.highScore}`.padStart(6, '0'), CANVAS_WIDTH / 2, 28);

    // Right column: timer or mode badge
    ctx.textAlign = 'right';
    ctx.font = 'bold 14px "Courier New", monospace';
    if (engine.modeTimer > 0) {
      const secs = Math.ceil(engine.modeTimer);
      ctx.fillStyle = secs <= 15 ? '#ff2a4b' : '#36f99f';
      ctx.fillText(`${secs}s`, CANVAS_WIDTH - 18, 30);
    } else if (engine.mode === GAME_MODE.CLASSIC) {
      const elroy = engine.ghostMap?.blinky?.elroyStage || 0;
      ctx.fillStyle = elroy > 0 ? '#ff2a4b' : '#94a3b8';
      ctx.fillText(elroy > 0 ? `ELROY ${elroy}` : engine.timing.globalMode, CANVAS_WIDTH - 18, 30);
    } else {
      ctx.fillStyle = '#a78bfa';
      ctx.fillText(engine.mode.toUpperCase(), CANVAS_WIDTH - 18, 30);
    }

    // Bottom HUD (Rows 34..35)
    const bottomY = (PLAYFIELD_BOTTOM_ROW + 2) * TILE_PX;
    const reserveLives = Math.max(0, engine.player.lives - 1);
    for (let i = 0; i < Math.min(5, reserveLives); i++) {
      const lx = 26 + i * 24;
      ctx.fillStyle = '#ffd82b';
      ctx.beginPath();
      ctx.moveTo(lx, bottomY);
      ctx.arc(lx, bottomY, 8, 0.35, Math.PI * 2 - 0.35);
      ctx.closePath();
      ctx.fill();
    }

    // Bonus fruit history bottom-right
    const hist = engine.bonusHistory;
    for (let i = 0; i < hist.length; i++) {
      this._drawBonusItem(
        ctx,
        CANVAS_WIDTH - 24 - i * 24,
        bottomY,
        hist[hist.length - 1 - i],
        0.9
      );
    }

    // Challenge Objective bar bottom-center
    if (engine.challengeMeta) {
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#36f99f';
      ctx.fillText(engine.challengeMeta.name, CANVAS_WIDTH / 2, bottomY - 6);
    }

    ctx.restore();
  }

  _drawBanner(ctx, text, color, tileRow) {
    ctx.save();
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(5, 9, 24, 0.85)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 70, tileRow * TILE_PX - 14, 140, 28);
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    ctx.fillText(text, CANVAS_WIDTH / 2, tileRow * TILE_PX);
    ctx.restore();
  }

  _drawIntermission(ctx, engine) {
    const progress = Math.max(0, Math.min(1, 1 - engine.stateTimer / 4.2));
    const midY = CANVAS_HEIGHT * 0.52;

    ctx.save();
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`INTERMISSION — STAGE ${engine.level} CLEAR`, CANVAS_WIDTH / 2, midY - 95);

    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('PRESS SPACE OR TAP TO CONTINUE', CANVAS_WIDTH / 2, midY + 95);

    // Phase 1: Blinky chases Player right-to-left; Phase 2: Giant Player chases Frightened Blinky left-to-right
    if (progress < 0.48) {
      const t = progress / 0.48;
      const pacX = CANVAS_WIDTH * (1.08 - t * 1.2);
      const ghostX = pacX + 55;

      ctx.fillStyle = '#ffd82b';
      const open = 0.2 + Math.abs(Math.sin(this.clock * 14)) * 0.5;
      ctx.beginPath();
      ctx.moveTo(pacX, midY);
      ctx.arc(pacX, midY, 14, Math.PI + open, Math.PI * 3 - open);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(ghostX, midY - 2, 14, Math.PI, 0);
      ctx.lineTo(ghostX + 14, midY + 14);
      ctx.lineTo(ghostX - 14, midY + 14);
      ctx.closePath();
      ctx.fill();
    } else {
      const t = (progress - 0.48) / 0.52;
      const ghostX = CANVAS_WIDTH * (-0.08 + t * 1.2);
      const pacX = ghostX - 72;

      ctx.fillStyle = '#2148ff';
      ctx.beginPath();
      ctx.arc(ghostX, midY - 2, 14, Math.PI, 0);
      ctx.lineTo(ghostX + 14, midY + 14);
      ctx.lineTo(ghostX - 14, midY + 14);
      ctx.closePath();
      ctx.fill();

      // Super-sized energized Player!
      ctx.fillStyle = '#ffd82b';
      const open = 0.15 + Math.abs(Math.sin(this.clock * 12)) * 0.55;
      ctx.beginPath();
      ctx.moveTo(pacX, midY);
      ctx.arc(pacX, midY, 34, open, Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
