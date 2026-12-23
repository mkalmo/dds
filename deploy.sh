set -e

npx webpack

path='/var/www/html/dds'

mkdir -p ${path}/dist

cp index-dist.html ${path}/index.html
cp styles.css ${path}
cp out.js ${path}
cp api.py config.py data_file.py web_helper.py ${path}
find bidding -name '*.py' -exec cp --parents -t ${path} {} +

cp dist/code.bundle.js ${path}/dist
