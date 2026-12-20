import tensorflow as tf
import numpy as np
import matplotlib.pyplot as plt
from PIL import Image
CLASSES = ["crazing", "inclusion", "patches", "pitted_surface", "rolled-in_scale", "scratches"]
IMAGE = "test.jpg"
# load model and image
model = tf.keras.models.load_model("model/efficientnet_b0.keras")
img = Image.open(IMAGE).convert("RGB").resize((224, 224))
x = np.array(img, dtype="float32")[None]  
#  split the model into parts
efficientnet = model.layers[-4]
pooling = model.layers[-3]
classifier = model.layers[-1]
# predict while TensorFlow records the maths
with tf.GradientTape() as tape:
    features = efficientnet(x)
    tape.watch(features)
    probs = classifier(pooling(features))
    best = int(np.argmax(probs[0]))
    score = probs[0, best]
# make the heatmap
gradients = tape.gradient(score, features)
importance = tf.reduce_mean(gradients, axis=(1, 2))
heatmap = tf.reduce_sum(features[0] * importance[0], axis=-1)
heatmap = np.maximum(heatmap.numpy(), 0) 
heatmap = heatmap / (heatmap.max() + 1e-8)  
heatmap = Image.fromarray(np.uint8(heatmap * 255)).resize((224, 224))
# 5. show it
plt.imshow(img)
plt.imshow(heatmap, cmap="jet", alpha=0.4)
plt.title(CLASSES[best])
plt.axis("off")
plt.savefig("storage/gradcam/result.png")
plt.show()