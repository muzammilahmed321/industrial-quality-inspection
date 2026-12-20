import uuid
import numpy as np
import tensorflow as tf
import matplotlib.pyplot as plt
from PIL import Image
CLASSES = ["crazing", "inclusion", "patches", "pitted_surface", "rolled-in_scale", "scratches"]
model = tf.keras.models.load_model("model/efficientnet_b0.keras")
# the three parts of the model
efficientnet = model.layers[-4]
pooling = model.layers[-3]
classifier = model.layers[-1]
def predict_image(image):
    x = np.array([image], dtype="float32")
    # step 1: predict, and let TensorFlow remember the maths
    with tf.GradientTape() as tape:
        features = efficientnet(x)
        tape.watch(features)
        result = classifier(pooling(features))
        index = int(np.argmax(result[0]))
        score = result[0, index]
    # find which features mattered
    gradients = tape.gradient(score, features)
    importance = tf.reduce_mean(gradients, axis=(1, 2))
    #  make the heatmap, with values from 0 to 1
    heatmap = tf.reduce_sum(features[0] * importance[0], axis=-1).numpy()
    heatmap = np.maximum(heatmap, 0)
    heatmap = heatmap / (heatmap.max() + 1e-8)
    heatmap = Image.fromarray(np.uint8(heatmap * 255)).resize((224, 224))
    # save the photo with the heatmap on top
    filename = uuid.uuid4().hex + ".png"
    plt.imsave("temp.png", np.array(heatmap), cmap="jet", vmin=0, vmax=255)
    colored = Image.open("temp.png").convert("RGB")
    Image.blend(image, colored, 0.4).save("storage/gradcam/" + filename)
    # return the answer
    probabilities = {}
    for name, value in zip(CLASSES, result[0]):
        probabilities[name] = float(value)
    return {
        "defect": CLASSES[index],
        "confidence": float(result[0, index]),
        "probabilities": probabilities,
        "gradcam_url": "/gradcam/" + filename
    }