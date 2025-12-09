# Game Tuning Guide

Quick reference for adjusting game balance and feel. All values are in [game.js](game.js#L12-L57) in the `CONFIG` object.

## Making the Game Easier

```javascript
// Increase gap between pipes
pipeGap: 250  // (default: 200)

// Reduce gravity (floatier bird)
gravity: 0.25  // (default: 0.35)

// Stronger jump
jumpStrength: -9  // (default: -7.5)

// Slower pipes
speed: 1.5  // (default: 2)

// Larger hitbox tolerance (make bird "smaller")
radius: 15  // (default: 18)

// Disable difficulty scaling
speedIncreaseInterval: 999  // (default: 10)
gapDecreaseInterval: 999    // (default: 15)
```

## Making the Game Harder

```javascript
// Decrease gap between pipes
pipeGap: 160  // (default: 200)

// Increase gravity (falls faster)
gravity: 0.45  // (default: 0.35)

// Weaker jump
jumpStrength: -6.5  // (default: -7.5)

// Faster pipes
speed: 3  // (default: 2)

// Larger hitbox (less forgiving)
radius: 20  // (default: 18)

// Aggressive difficulty scaling
speedIncreaseInterval: 5   // (default: 10)
gapDecreaseInterval: 5     // (default: 15)
gapDecreaseAmount: 10      // (default: 5)
```

## Visual Adjustments

```javascript
// Change colors
colors: {
    sky: '#87CEEB',      // Light blue sky
    pipe: '#228B22',     // Forest green pipes
    ground: '#8B4513',   // Saddle brown ground
    grass: '#32CD32'     // Lime green grass
}

// Adjust bird size
width: 50,   // (default: 40)
height: 50   // (default: 40)

// Adjust pipe width
width: 70    // (default: 60)
```

## Gameplay Tweaks

```javascript
// More frequent pipes (harder)
spawnInterval: 120  // (default: 150)

// Less frequent pipes (easier)
spawnInterval: 180  // (default: 150)

// Disable sound effects
audio: {
    enabled: false
}
```

## Common Balance Scenarios

### **Casual Mode** (for beginners)
```javascript
bird: {
    gravity: 0.28,
    jumpStrength: -8,
    radius: 15
},
pipes: {
    initialGap: 240,
    speed: 1.8
}
```

### **Hard Mode** (for experts)
```javascript
bird: {
    gravity: 0.42,
    jumpStrength: -7,
    radius: 20
},
pipes: {
    initialGap: 170,
    minGap: 120,
    speed: 2.5,
    maxSpeed: 5
}
```

### **Flappy Original** (classic feel)
```javascript
bird: {
    gravity: 0.35,
    jumpStrength: -7.5,
},
pipes: {
    initialGap: 200,
    speed: 2
},
difficulty: {
    speedIncreaseInterval: 999,  // No scaling
    gapDecreaseInterval: 999
}
```

## Physics Experimentation

### Moon Gravity
```javascript
gravity: 0.15
jumpStrength: -5
```

### Super Floaty
```javascript
gravity: 0.2
jumpStrength: -10
```

### Fast & Furious
```javascript
gravity: 0.5
jumpStrength: -9
speed: 4
spawnInterval: 100
```

## Tips for Tuning

1. **Jump Arc**: The ratio of `jumpStrength` to `gravity` determines the arc
   - Higher ratio = higher jumps
   - Lower ratio = shorter hops

2. **Reaction Time**: `speed × spawnInterval` determines how much time players have to react
   - Lower product = less time to react

3. **Difficulty Curve**:
   - Fast scaling = short sessions, high intensity
   - Slow scaling = long sessions, gradual challenge

4. **Hitbox Feel**:
   - Smaller radius = more forgiving (recommended for casual)
   - Larger radius = more challenging (recommended for hardcore)

## Testing Your Changes

After modifying CONFIG:
1. Refresh the browser
2. Play 5-10 games to get a feel
3. Check if you can reach score 20+ (good difficulty curve)
4. Verify the game feels fair (not too easy/hard)
5. Test on mobile if you changed touch-related values

## Quick Reload Tip

Add this to the end of [game.js](game.js) for development:
```javascript
// Auto-reload on file change (development only)
if (window.location.hostname === 'localhost') {
    console.log('Dev mode: CONFIG loaded', CONFIG);
}
```

## Recommended Starting Points

**First-time players**: Start with default values
**After 10 games**: Adjust based on average score
- Score < 5: Make easier
- Score 5-15: Good balance
- Score > 20: Make harder

Happy tuning! 🎮
